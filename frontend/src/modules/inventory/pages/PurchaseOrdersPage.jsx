import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Boxes,
  Truck,
  ReceiptIndianRupee as Receipt,
  PlusCircle,
  Download,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  FileCheck,
  ChevronRight,
  Eye,
  X,
  Plus,
  Trash2,
  FileText,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { billingApi } from '@/modules/inventory/api/inventoryApi';

export default function PurchaseOrdersPage() {
  const navigate = useNavigate();
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [selectedPoId, setSelectedPoId] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showNewPoModal, setShowNewPoModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Suppliers and Catalogue Items from DB
  const [suppliers, setSuppliers] = useState([]);
  const [catalogueItems, setCatalogueItems] = useState([]);

  // New PO State
  const [newPoSupplier, setNewPoSupplier] = useState('');
  const [newPoDate, setNewPoDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newPoNotes, setNewPoNotes] = useState('Replenishment stock purchase order');
  const [newPoLines, setNewPoLines] = useState([
    { variantId: '', name: '', qty: '10', price: '100', taxRate: '12' }
  ]);

  const loadAll = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [poRes, supRes, itemsRes] = await Promise.all([
        billingApi.getPurchaseOrders(),
        billingApi.getSuppliers(),
        billingApi.getCatalogueItems(),
      ]);

      const poList = Array.isArray(poRes) ? poRes : (poRes?.data || []);
      const supList = Array.isArray(supRes) ? supRes : (supRes?.data || []);
      const itmList = Array.isArray(itemsRes) ? itemsRes : (itemsRes?.data || itemsRes?.items || []);

      setPurchaseOrders(poList);
      if (poList.length > 0) {
        setSelectedPoId(prev => (poList.some(p => p.id === prev) ? prev : poList[0].id));
      } else {
        setSelectedPoId('');
      }

      setSuppliers(supList);
      if (supList.length > 0 && !newPoSupplier) {
        setNewPoSupplier(supList[0].id);
      }

      setCatalogueItems(itmList);
      if (itmList.length > 0 && (!newPoLines[0] || !newPoLines[0].variantId)) {
        const firstVariant = itmList[0].variants?.[0];
        const cost = Number(firstVariant?.prices?.[0]?.price || itmList[0].mrp || 100);
        setNewPoLines([
          {
            variantId: firstVariant?.id || itmList[0].id,
            name: itmList[0].name,
            qty: '10',
            price: String(cost),
            taxRate: '12',
          }
        ]);
      }
    } catch (err) {
      console.error('Failed to load purchase orders:', err);
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to load purchase orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return purchaseOrders.filter((po) => {
      if (statusFilter !== 'ALL' && po.status !== statusFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          po.id?.toLowerCase().includes(q) ||
          po.orderNo?.toLowerCase().includes(q) ||
          po.supplierName?.toLowerCase().includes(q) ||
          po.destination?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [purchaseOrders, statusFilter, search]);

  const selectedPo = useMemo(() => {
    return purchaseOrders.find(p => p.id === selectedPoId) || purchaseOrders[0] || null;
  }, [purchaseOrders, selectedPoId]);

  const totalCommitted = useMemo(() => {
    return purchaseOrders.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
  }, [purchaseOrders]);

  const pendingDeliveryCount = useMemo(() => {
    return purchaseOrders.filter(p => p.status === 'SENT' || p.status === 'PARTIALLY_RECEIVED').length;
  }, [purchaseOrders]);

  const handleAddLine = () => {
    if (catalogueItems.length === 0) return;
    const item = catalogueItems[0];
    const v = item.variants?.[0];
    const cost = Number(v?.prices?.[0]?.price || item.mrp || 100);
    setNewPoLines(prev => [
      ...prev,
      {
        variantId: v?.id || item.id,
        name: item.name,
        qty: '10',
        price: String(cost),
        taxRate: '12',
      }
    ]);
  };

  const handleRemoveLine = (idx) => {
    setNewPoLines(prev => prev.filter((_, i) => i !== idx));
  };

  const handleLineChange = (idx, field, val) => {
    setNewPoLines(prev => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: val };
      if (field === 'variantId') {
        const item = catalogueItems.find(it => it.variants?.some(v => v.id === val) || it.id === val);
        if (item) {
          copy[idx].name = item.name;
          const v = item.variants?.find(v => v.id === val) || item.variants?.[0];
          const cost = Number(v?.prices?.[0]?.price || item.mrp || 100);
          copy[idx].price = String(cost);
        }
      }
      return copy;
    });
  };

  const handleCreatePo = async (e) => {
    e.preventDefault();
    if (!newPoSupplier) {
      setErrorMessage('Please select a supplier.');
      return;
    }
    if (newPoLines.length === 0) {
      setErrorMessage('Please add at least one line item.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      const payload = {
        supplierId: newPoSupplier,
        expectedAt: newPoDate,
        notes: newPoNotes.trim() || undefined,
        lines: newPoLines.map(line => ({
          variantId: line.variantId,
          orderedQty: String(line.qty || 1),
          unitCost: String(line.price || 0),
          taxRate: String(line.taxRate || 12),
        })),
      };

      const res = await billingApi.createPurchaseOrder(payload);
      setSuccessMessage(`Purchase order created successfully!`);
      setTimeout(() => setSuccessMessage(''), 4000);
      setShowNewPoModal(false);

      await loadAll();
      if (res?.id) setSelectedPoId(res.id);
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to create purchase order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      await billingApi.updatePurchaseOrderStatus(orderId, newStatus);
      setSuccessMessage(`Order status updated to ${newStatus}`);
      setTimeout(() => setSuccessMessage(''), 3000);
      await loadAll();
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to update order status');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'SENT':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">SENT</span>;
      case 'PARTIALLY_RECEIVED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">PARTLY RECEIVED</span>;
      case 'RECEIVED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800">RECEIVED</span>;
      case 'CLOSED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">CLOSED</span>;
      case 'CANCELLED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">CANCELLED</span>;
      case 'DRAFT':
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-800">DRAFT</span>;
    }
  };

  return (
    <div className="owner-page-container w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Purchase Orders & Inbound Supply
            </h1>
            <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-teal-100 text-teal-800">
              LIVE PROCUREMENT
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Manage procurement lifecycles, vendor PO commitments, and automated replenishment.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadAll}
            disabled={loading}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs shadow-sm transition-colors"
            title="Refresh orders"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-teal-600' : ''}`} />
          </button>
          <button
            onClick={() => navigate('/inventory/grn')}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-sm font-semibold shadow-sm transition-colors flex items-center gap-1.5"
          >
            <FileCheck className="w-4 h-4 text-teal-600" />
            <span>Goods Receipt (GRN)</span>
          </button>
          <button
            onClick={() => setShowNewPoModal(true)}
            className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow transition-colors flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Purchase Order</span>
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
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage('')} className="text-rose-700 hover:text-rose-900 font-bold">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 Operational KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Committed POs
            </span>
            <div className="w-8 h-8 rounded bg-teal-50 text-teal-700 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono mt-2">
            ₹{totalCommitted.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-600"></span>
            <span>{purchaseOrders.length} Total Orders</span>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending Inbound Delivery
            </span>
            <div className="w-8 h-8 rounded bg-amber-50 text-amber-700 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono mt-2">
            {pendingDeliveryCount} <span className="text-sm font-normal text-slate-500">POs</span>
          </div>
          <div className="text-xs text-amber-700 font-semibold mt-1 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Awaiting vendor fulfillment</span>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Registered Suppliers
            </span>
            <div className="w-8 h-8 rounded bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono mt-2">
            {suppliers.length} <span className="text-sm font-normal text-slate-500">Vendors</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Active in procurement ledger
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Catalogue Items
            </span>
            <div className="w-8 h-8 rounded bg-rose-50 text-rose-700 flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono mt-2">
            {catalogueItems.length} <span className="text-sm font-normal text-slate-500">SKUs</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Available for replenishment
          </div>
        </div>
      </div>

      {/* Two Column Master-Detail Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: PO Register Table (8 of 12) */}
        <div className="xl:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          {/* Status Tabs Bar */}
          <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100 text-xs">
            {['ALL', 'SENT', 'PARTIALLY_RECEIVED', 'RECEIVED', 'DRAFT', 'CLOSED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  statusFilter === st
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'ALL' ? 'All Orders' : st.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by PO # or vendor name..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-teal-600 focus:bg-white"
            />
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                  <th className="px-3 py-2.5">PO Ref #</th>
                  <th className="px-3 py-2.5">Supplier Name</th>
                  <th className="px-3 py-2.5">Order Date</th>
                  <th className="px-3 py-2.5">Expected Delivery</th>
                  <th className="px-3 py-2.5 text-right">Amount (₹)</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-teal-600" />
                      <p className="mt-1">Loading purchase orders...</p>
                    </td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      <Receipt className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-600">No purchase orders found</p>
                      <button
                        onClick={() => setShowNewPoModal(true)}
                        className="mt-2 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-semibold shadow"
                      >
                        + Create Purchase Order
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((po) => {
                    const isSelected = po.id === selectedPo?.id;
                    return (
                      <tr
                        key={po.id}
                        onClick={() => setSelectedPoId(po.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-teal-50/60 font-semibold' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-3 py-3 font-mono font-bold text-teal-900">
                          {po.orderNo || po.id.slice(0, 8)}
                        </td>
                        <td className="px-3 py-3">
                          <div className="text-slate-900 font-semibold">{po.supplierName}</div>
                          <div className="text-[11px] text-slate-400">{po.destination}</div>
                        </td>
                        <td className="px-3 py-3 text-slate-500">{po.orderDate}</td>
                        <td className="px-3 py-3 text-slate-700 font-medium">{po.expectedDelivery}</td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-slate-900">
                          ₹{Number(po.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-3">
                          {getStatusBadge(po.status)}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPoId(po.id);
                            }}
                            className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Selected PO Detail & GRN Link (4 of 12) */}
        <div className="xl:col-span-4 space-y-5 sticky top-20">
          {!selectedPo ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center text-slate-400 space-y-2">
              <Receipt className="w-10 h-10 mx-auto text-slate-300" />
              <h4 className="text-sm font-bold text-slate-700">No Purchase Order Selected</h4>
              <p className="text-xs text-slate-500">
                Select a purchase order from the table to view line items, tax breakdown, and receive stock.
              </p>
              <button
                onClick={() => setShowNewPoModal(true)}
                className="mt-2 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-semibold shadow hover:bg-teal-800"
              >
                + Create New PO
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <span className="font-mono text-xs font-bold text-teal-800">{selectedPo.orderNo || selectedPo.id}</span>
                  <h3 className="font-bold text-slate-900 text-sm mt-0.5">{selectedPo.supplierName}</h3>
                </div>
                {getStatusBadge(selectedPo.status)}
              </div>

              <div className="space-y-1.5 text-slate-600 bg-slate-50 p-3 rounded-lg">
                <div className="flex justify-between">
                  <span>Destination:</span>
                  <strong className="text-slate-800">{selectedPo.destination}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Expected Date:</span>
                  <strong className="text-slate-800">{selectedPo.expectedDelivery}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Payment Terms:</span>
                  <strong className="text-slate-800">{selectedPo.paymentTerms}</strong>
                </div>
              </div>

              {/* Line items list */}
              <div className="space-y-2">
                <div className="font-semibold text-slate-700 uppercase tracking-wider text-[11px]">
                  Order Items ({(selectedPo.items || []).length})
                </div>
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                  {(selectedPo.items || []).length === 0 ? (
                    <div className="p-3 text-center text-slate-400">No line items recorded</div>
                  ) : (
                    selectedPo.items.map((item, idx) => (
                      <div key={idx} className="p-2.5 flex items-center justify-between bg-white text-xs">
                        <div>
                          <div className="font-semibold text-slate-900">{item.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {item.orderedQty} {item.uom} @ ₹{Number(item.unitPrice || 0).toFixed(2)}
                            {Number(item.receivedQty || 0) > 0 && (
                              <span className="text-emerald-700 ml-1.5 font-bold">
                                (Recv: {item.receivedQty})
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="font-mono font-bold text-slate-900 text-right">
                          ₹{Number(item.total || 0).toFixed(2)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Financial Summary */}
              <div className="p-3 bg-teal-900 text-white rounded-xl space-y-1.5 font-mono">
                <div className="flex justify-between text-teal-200">
                  <span>Subtotal:</span>
                  <span>₹{Number(selectedPo.subtotal || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-teal-200">
                  <span>GST Tax Total:</span>
                  <span>₹{Number(selectedPo.gstTotal || 0).toFixed(2)}</span>
                </div>
                <div className="pt-2 border-t border-teal-800 flex justify-between font-bold text-sm text-emerald-300">
                  <span>Net Total Amount:</span>
                  <span>₹{Number(selectedPo.totalAmount || 0).toFixed(2)}</span>
                </div>
              </div>

              {/* Status Actions */}
              <div className="flex items-center gap-2 pt-1">
                {selectedPo.status === 'DRAFT' && (
                  <button
                    onClick={() => handleUpdateStatus(selectedPo.id, 'SENT')}
                    className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition"
                  >
                    Mark Sent
                  </button>
                )}
                {selectedPo.status !== 'CANCELLED' && selectedPo.status !== 'CLOSED' && (
                  <button
                    onClick={() => handleUpdateStatus(selectedPo.id, 'CLOSED')}
                    className="px-3 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition"
                  >
                    Close
                  </button>
                )}
              </div>

              {/* Primary Inward Action Button */}
              <button
                onClick={() => navigate(`/inventory/grn?poId=${selectedPo.id}`)}
                className="w-full py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs shadow flex items-center justify-center gap-2 transition-colors"
              >
                <FileCheck className="w-4 h-4" />
                <span>Inward Physical Goods (Create GRN)</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* New Purchase Order Modal */}
      {showNewPoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <form onSubmit={handleCreatePo} className="bg-white rounded-xl shadow-2xl max-w-xl w-full border border-slate-200 p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Generate New Purchase Order</h3>
              <button type="button" onClick={() => setShowNewPoModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Vendor / Supplier *</label>
                <select
                  value={newPoSupplier}
                  onChange={(e) => setNewPoSupplier(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                  required
                >
                  {suppliers.length > 0 ? (
                    suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.category || 'General'})
                      </option>
                    ))
                  ) : (
                    <option value="">No suppliers available. Please create a supplier first.</option>
                  )}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Expected Delivery Date</label>
                <input
                  type="date"
                  value={newPoDate}
                  onChange={(e) => setNewPoDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Notes / PO Description</label>
                <input
                  type="text"
                  value={newPoNotes}
                  onChange={(e) => setNewPoNotes(e.target.value)}
                  placeholder="e.g. Monthly replenishment"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
            </div>

            {/* Line items section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700 uppercase">Order Items</label>
                <button
                  type="button"
                  onClick={handleAddLine}
                  className="px-2 py-1 rounded bg-teal-50 text-teal-700 hover:bg-teal-100 font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Item
                </button>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {newPoLines.map((line, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="flex-1">
                      <select
                        value={line.variantId}
                        onChange={(e) => handleLineChange(idx, 'variantId', e.target.value)}
                        className="w-full h-8 px-2 rounded border border-slate-200 bg-white text-xs font-semibold"
                        required
                      >
                        {catalogueItems.map((item) => {
                          const v = item.variants?.[0];
                          return (
                            <option key={v?.id || item.id} value={v?.id || item.id}>
                              {item.name} ({v?.sku || 'SKU'})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="w-20">
                      <input
                        type="number"
                        min="1"
                        value={line.qty}
                        onChange={(e) => handleLineChange(idx, 'qty', e.target.value)}
                        placeholder="Qty"
                        className="w-full h-8 px-2 rounded border border-slate-200 font-mono text-center"
                        required
                      />
                    </div>

                    <div className="w-24">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={line.price}
                        onChange={(e) => handleLineChange(idx, 'price', e.target.value)}
                        placeholder="Price ₹"
                        className="w-full h-8 px-2 rounded border border-slate-200 font-mono text-right"
                        required
                      />
                    </div>

                    <div className="w-20">
                      <select
                        value={line.taxRate}
                        onChange={(e) => handleLineChange(idx, 'taxRate', e.target.value)}
                        className="w-full h-8 px-1 rounded border border-slate-200 bg-white text-xs font-mono"
                      >
                        <option value="0">0%</option>
                        <option value="5">5%</option>
                        <option value="12">12%</option>
                        <option value="18">18%</option>
                      </select>
                    </div>

                    {newPoLines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowNewPoModal(false)}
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
                <span>Create Purchase Order</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
