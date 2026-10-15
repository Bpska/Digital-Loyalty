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
  Loader2
} from 'lucide-react';
import { inventoryApi } from '@/lib/api';

export default function SuppliersMasterPage() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_suppliers');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [selectedSupplierId, setSelectedSupplierId] = useState('');

  useEffect(() => {
    async function loadSuppliers() {
      try {
        const res = await inventoryApi.getItems();
        // Check if there are vendors associated with items or suppliers endpoint
        if (suppliers.length === 0) {
          const saved = localStorage.getItem('klyro_suppliers');
          if (saved) {
            setSuppliers(JSON.parse(saved));
          }
        }
      } catch (e) {
        console.warn('Suppliers load fallback:', e);
      }
    }
    loadSuppliers();
  }, []);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showNewSupplierModal, setShowNewSupplierModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');

  // New Supplier Form
  const [newSupName, setNewSupName] = useState('');
  const [newSupCat, setNewSupCat] = useState('Pharmacy');
  const [newSupContact, setNewSupContact] = useState('');
  const [newSupPhone, setNewSupPhone] = useState('');
  const [newSupEmail, setNewSupEmail] = useState('');
  const [newSupGstin, setNewSupGstin] = useState('');
  const [newSupDrugLic, setNewSupDrugLic] = useState('');
  const [newSupTerms, setNewSupTerms] = useState('Net 30 Days');
  const [newSupLimit, setNewSupLimit] = useState(100000);

  // Filtered suppliers
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      if (categoryFilter !== 'ALL' && s.category !== categoryFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.gstin.toLowerCase().includes(q) ||
          s.contactPerson.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [suppliers, categoryFilter, search]);

  const selectedSupplier = useMemo(() => {
    return suppliers.find(s => s.id === selectedSupplierId) || suppliers[0];
  }, [suppliers, selectedSupplierId]);

  // Aggregate stats
  const totalPayables = useMemo(() => {
    return suppliers.reduce((sum, s) => sum + s.outstandingBalance, 0);
  }, [suppliers]);

  const overdueVendorsCount = useMemo(() => {
    return suppliers.filter(s => s.overdueAmount > 0).length;
  }, [suppliers]);

  const handleAddSupplier = (e) => {
    e.preventDefault();
    const created = {
      id: `sup-${Math.floor(10 + Math.random() * 90)}`,
      name: newSupName || 'New Supplier Agency',
      hub: 'Odisha Logistics Hub',
      category: newSupCat,
      contactPerson: newSupContact || 'Representative',
      phone: newSupPhone || '+91 98000 00000',
      email: newSupEmail || 'vendor@example.com',
      gstin: newSupGstin || '21AABC00000Z1',
      drugLicense: newSupDrugLic || 'DL-20B-ACTIVE',
      rating: 4.8,
      status: 'ACTIVE',
      creditTerms: newSupTerms,
      creditLimit: Number(newSupLimit) || 100000,
      outstandingBalance: 0.0,
      overdueAmount: 0.0,
      totalSpendYear: 0.0,
      avgLeadDays: 2,
      bankDetails: {
        bankName: 'HDFC Bank',
        accNo: '502000000000',
        ifsc: 'HDFC0000001'
      },
      recentInvoices: [],
      ledgerEntries: []
    };
    const updated = [created, ...suppliers];
    setSuppliers(updated);
    localStorage.setItem('klyro_suppliers', JSON.stringify(updated));
    setSelectedSupplierId(created.id);
    setShowNewSupplierModal(false);
  };

  const handleRecordPayment = (e) => {
    e.preventDefault();
    const amt = Number(paymentAmount) || 0;
    if (amt <= 0) return;

    setSuppliers(prev => prev.map(s => {
      if (s.id === selectedSupplier.id) {
        const newBal = Math.max(0, s.outstandingBalance - amt);
        const newLedger = [
          {
            id: `led-${Date.now()}`,
            date: 'Today • 14 Oct',
            type: 'PAYMENT',
            ref: `TXN-NEFT-${Math.floor(10000 + Math.random() * 90000)}`,
            debit: 0,
            credit: amt,
            balance: newBal
          },
          ...s.ledgerEntries
        ];
        return {
          ...s,
          outstandingBalance: newBal,
          ledgerEntries: newLedger
        };
      }
      return s;
    }));
    setShowPaymentModal(false);
    setPaymentAmount('');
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
              Across active supplier invoices
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center text-amber-700 border border-amber-100">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-rose-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-rose-700 uppercase tracking-wider">
              Overdue Invoices
            </span>
            <div className="text-2xl font-bold text-rose-900 mt-1">
              {overdueVendorsCount} <span className="text-sm font-normal text-slate-500">Vendors</span>
            </div>
            <span className="text-xs text-rose-700 font-semibold mt-1 block">
              Immediate settlement required
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 flex items-center justify-center text-rose-700 border border-rose-100">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Avg Payment Cycle
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              21 <span className="text-sm font-normal text-slate-500">Days</span>
            </div>
            <span className="text-xs text-teal-700 font-semibold mt-1 block">
              Net 30 Benchmark
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-700 border border-indigo-100">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Master-Detail Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Suppliers Directory List (5 of 12) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4">
          {/* Search & Category Filter */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vendor, GSTIN, contact..."
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-teal-600 focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {['ALL', 'Pharmacy', 'F&B / Dairy', 'General / Hotel'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition-colors ${
                    categoryFilter === cat
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat === 'ALL' ? 'All Vendors' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Supplier Cards List */}
          <div className="space-y-2.5 max-h-[720px] overflow-y-auto pr-1">
            {filteredSuppliers.map((sup) => {
              const isSelected = sup.id === selectedSupplier.id;
              const hasOverdue = sup.overdueAmount > 0;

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
                          {sup.category}
                        </span>
                        <span className="text-xs font-semibold text-amber-600 flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {sup.rating}
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm mt-1">
                        {sup.name}
                      </h3>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        GST: {sup.gstin}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-slate-400 font-semibold uppercase">Payable</div>
                      <div className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                        ₹{sup.outstandingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </div>
                      {hasOverdue && (
                        <span className="text-[10px] text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded font-semibold block mt-1">
                          Overdue: ₹{sup.overdueAmount.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-2.5 mt-2.5 border-t border-slate-100">
                    <span>Terms: <strong className="text-slate-700">{sup.creditTerms}</strong></span>
                    <span>Lead: <strong className="text-slate-700">{sup.avgLeadDays} Days</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Supplier Master Ledger (7 of 12) */}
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
                        {selectedSupplier.category || 'General'} Distributor
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Active Vendor
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 mt-1">
                      {selectedSupplier.name}
                    </h2>
                    <p className="text-xs text-slate-500">{selectedSupplier.hub || 'Direct Vendor'}</p>
                  </div>

                  <div className="flex items-center gap-2">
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
                    <div>Drug Lic / FSSAI: <strong className="font-mono text-slate-800">{selectedSupplier.drugLicense || '—'}</strong></div>
                    <div>Lead Time: <strong className="text-slate-800">{selectedSupplier.avgLeadDays || 2} Business Days</strong></div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg space-y-1">
                    <span className="text-slate-400 font-semibold uppercase">Credit & Bank</span>
                    <div>Terms: <strong className="text-slate-800">{selectedSupplier.creditTerms || 'Net 30'}</strong></div>
                    <div>Limit: <strong className="font-mono text-slate-800">₹{Number(selectedSupplier.creditLimit || 0).toLocaleString('en-IN')}</strong></div>
                    <div>Bank: <strong className="text-slate-800">{selectedSupplier.bankDetails?.bankName || 'Verified Account'}</strong></div>
                  </div>
                </div>
              </div>

              {/* Ledger Statement Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">Running Ledger Account</h3>
                    <p className="text-xs text-slate-500">Invoices booked, payments settled, and running balance.</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-semibold uppercase">Current Balance</span>
                    <div className="text-lg font-bold text-slate-900 font-mono">
                      ₹{Number(selectedSupplier.outstandingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">Reference No</th>
                    <th className="px-3 py-2.5 text-right">Debit (₹)</th>
                    <th className="px-3 py-2.5 text-right">Credit (₹)</th>
                    <th className="px-3 py-2.5 text-right">Balance (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedSupplier.ledgerEntries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        No previous ledger entries found for this supplier.
                      </td>
                    </tr>
                  ) : (
                    selectedSupplier.ledgerEntries.map((led) => (
                      <tr key={led.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-3 py-2.5 text-slate-600">{led.date}</td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              led.type === 'INVOICE'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {led.type}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-800">{led.ref}</td>
                        <td className="px-3 py-2.5 text-right font-mono font-medium text-slate-900">
                          {led.debit > 0 ? `₹${led.debit.toFixed(2)}` : '-'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-medium text-emerald-700">
                          {led.credit > 0 ? `₹${led.credit.toFixed(2)}` : '-'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">
                          ₹{led.balance.toFixed(2)}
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
      {showPaymentModal && (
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
                Outstanding Balance: <strong className="text-teal-800 font-mono">₹{selectedSupplier.outstandingBalance.toFixed(2)}</strong>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 uppercase">
                Payment Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                placeholder="Enter amount to pay"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono font-bold"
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
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
              >
                Post Payment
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
                <label className="font-semibold text-slate-700 uppercase">Vendor Name *</label>
                <input
                  type="text"
                  required
                  value={newSupName}
                  onChange={(e) => setNewSupName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 font-medium"
                  placeholder="e.g. Alkem Labs Regional Depot"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Category</label>
                <select
                  value={newSupCat}
                  onChange={(e) => setNewSupCat(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                >
                  <option>Pharmacy</option>
                  <option>F&B / Dairy</option>
                  <option>General / Hotel</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Contact Person</label>
                <input
                  type="text"
                  value={newSupContact}
                  onChange={(e) => setNewSupContact(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Phone Number</label>
                <input
                  type="text"
                  value={newSupPhone}
                  onChange={(e) => setNewSupPhone(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Email Address</label>
                <input
                  type="email"
                  value={newSupEmail}
                  onChange={(e) => setNewSupEmail(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">GSTIN *</label>
                <input
                  type="text"
                  required
                  value={newSupGstin}
                  onChange={(e) => setNewSupGstin(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  placeholder="21XXXXX0000X1Z1"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Drug Lic / FSSAI</label>
                <input
                  type="text"
                  value={newSupDrugLic}
                  onChange={(e) => setNewSupDrugLic(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Credit Terms</label>
                <select
                  value={newSupTerms}
                  onChange={(e) => setNewSupTerms(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                >
                  <option>Net 7 Days</option>
                  <option>Net 15 Days</option>
                  <option>Net 21 Days</option>
                  <option>Net 30 Days</option>
                  <option>Net 45 Days</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Credit Limit (₹)</label>
                <input
                  type="number"
                  value={newSupLimit}
                  onChange={(e) => setNewSupLimit(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                />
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
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
              >
                Create Supplier Record
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
