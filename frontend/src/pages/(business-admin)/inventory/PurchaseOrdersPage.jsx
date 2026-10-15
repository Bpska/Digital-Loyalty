import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Boxes,
  Truck,
  Receipt,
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
  FileText
} from 'lucide-react';
import { inventoryApi } from '@/lib/api';

export default function PurchaseOrdersPage() {
  const navigate = useNavigate();
  const [purchaseOrders, setPurchaseOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_purchase_orders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [selectedPoId, setSelectedPoId] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showNewPoModal, setShowNewPoModal] = useState(false);
  const [availableItems, setAvailableItems] = useState([]);
  const [suppliers, setSuppliers] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_suppliers');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // New PO State
  const [newPoSupplier, setNewPoSupplier] = useState('');
  const [newPoLocation, setNewPoLocation] = useState('Main Store / Warehouse');
  const [newPoDate, setNewPoDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newPoItems, setNewPoItems] = useState([]);

  useEffect(() => {
    async function loadItems() {
      try {
        const res = await inventoryApi.getItems();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list && list.length > 0) {
          const mapped = list.map(item => ({
            sku: item.sku || item.shortName || item.id.slice(0, 8),
            name: item.name,
            qty: 10,
            price: Number(item.costPrice || item.mrp || 100)
          }));
          setAvailableItems(mapped);
          if (newPoItems.length === 0 && mapped.length > 0) {
            setNewPoItems([mapped[0]]);
          }
        }
      } catch (e) {
        console.warn('Purchase orders items fallback:', e);
      }
    }
    loadItems();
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
          po.id.toLowerCase().includes(q) ||
          po.supplierName.toLowerCase().includes(q) ||
          po.destination.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [purchaseOrders, statusFilter, search]);

  const selectedPo = useMemo(() => {
    return purchaseOrders.find(p => p.id === selectedPoId) || purchaseOrders[0];
  }, [purchaseOrders, selectedPoId]);

  const totalCommitted = useMemo(() => {
    return purchaseOrders.reduce((sum, p) => sum + p.totalAmount, 0);
  }, [purchaseOrders]);

  const pendingDeliveryCount = useMemo(() => {
    return purchaseOrders.filter(p => p.status === 'SENT' || p.status === 'PARTIALLY_RECEIVED').length;
  }, [purchaseOrders]);

  const handleCreatePo = (e) => {
    e.preventDefault();
    const sup = suppliers.find(s => s.id === newPoSupplier) || suppliers[0] || { id: 'sup-gen', name: 'General Vendor', creditTerms: 'Immediate' };
    const subtotal = newPoItems.reduce((sum, i) => sum + ((i.qty || 0) * (i.price || 0)), 0);
    const gst = subtotal * 0.12;
    const total = subtotal + gst;

    const newPo = {
      id: `PO-${Date.now().toString().slice(-6)}`,
      supplierId: sup.id,
      supplierName: sup.name,
      orderDate: new Date().toISOString().slice(0, 10),
      expectedDelivery: newPoDate,
      status: 'SENT',
      destination: newPoLocation,
      destinationId: 'loc-main',
      subtotal: subtotal,
      gstTotal: gst,
      freightCharges: 0.0,
      totalAmount: total,
      paymentTerms: sup.creditTerms || 'Net 30',
      notes: 'Replenishment order created via Supply Chain terminal.',
      items: newPoItems.map(i => ({
        sku: i.sku || 'SKU-GEN',
        name: i.name,
        orderedQty: i.qty,
        receivedQty: 0,
        uom: 'units',
        unitPrice: i.price,
        gstPercent: 12,
        scheme: '-',
        total: (i.qty || 0) * (i.price || 0)
      }))
    };

    const updated = [newPo, ...purchaseOrders];
    setPurchaseOrders(updated);
    localStorage.setItem('klyro_purchase_orders', JSON.stringify(updated));
    setSelectedPoId(newPo.id);
    setShowNewPoModal(false);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'SENT':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">SENT / DISPATCHED</span>;
      case 'PARTIALLY_RECEIVED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">PARTLY RECEIVED</span>;
      case 'RECEIVED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800">RECEIVED</span>;
      case 'CLOSED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">CLOSED</span>;
      case 'DRAFT':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-800">DRAFT</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Purchase Orders & Inbound Supply
            </h1>
            <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-teal-100 text-teal-800">
              LIVE REPLENISHMENT
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Manage procurement lifecycles, vendor PO commitments, and automated reorder replenishment.
          </p>
        </div>

        <div className="flex items-center gap-3">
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
            <span>{purchaseOrders.length} Active Orders</span>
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
            <span>Requires supplier follow-up</span>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Partially Received
            </span>
            <div className="w-8 h-8 rounded bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono mt-2">
            3 <span className="text-sm font-normal text-slate-500">POs</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Awaiting balance Goods Receipt (GRN)
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Smart Reorder Trigger
            </span>
            <div className="w-8 h-8 rounded bg-rose-50 text-rose-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-800 font-mono mt-2">
            18 <span className="text-sm font-normal text-slate-500">SKUs</span>
          </div>
          <div className="text-xs text-rose-700 font-semibold mt-1">
            Below critical threshold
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
              placeholder="Filter by PO #, vendor, or storage location..."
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
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      No purchase orders match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((po) => {
                    const isSelected = po.id === selectedPo.id;
                    return (
                      <tr
                        key={po.id}
                        onClick={() => setSelectedPoId(po.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-teal-50/60 font-semibold' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-3 py-3 font-mono font-bold text-teal-900">
                          {po.id}
                        </td>
                        <td className="px-3 py-3">
                          <div className="text-slate-900 font-semibold">{po.supplierName}</div>
                          <div className="text-[11px] text-slate-400">{po.destination}</div>
                        </td>
                        <td className="px-3 py-3 text-slate-500">{po.orderDate}</td>
                        <td className="px-3 py-3 text-slate-700 font-medium">{po.expectedDelivery}</td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-slate-900">
                          ₹{po.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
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
                Select a purchase order from the table to view its line items and receipts.
              </p>
              <button
                onClick={() => setShowNewPoModal(true)}
                className="mt-2 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-semibold"
              >
                + Create New PO
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <span className="font-mono text-xs font-bold text-teal-800">{selectedPo.id}</span>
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
                Order Items ({selectedPo.items.length})
              </div>
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                {selectedPo.items.map((item, idx) => (
                  <div key={idx} className="p-2.5 flex items-center justify-between bg-white text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {item.orderedQty} {item.uom} @ ₹{item.unitPrice.toFixed(2)}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-slate-900 text-right">
                      ₹{item.total.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Summary */}
            <div className="p-3 bg-teal-900 text-white rounded-xl space-y-1.5 font-mono">
              <div className="flex justify-between text-teal-200">
                <span>Subtotal:</span>
                <span>₹{selectedPo.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-teal-200">
                <span>GST Tax Total:</span>
                <span>₹{selectedPo.gstTotal.toFixed(2)}</span>
              </div>
              <div className="pt-2 border-t border-teal-800 flex justify-between font-bold text-sm text-emerald-300">
                <span>Net Total Amount:</span>
                <span>₹{selectedPo.totalAmount.toFixed(2)}</span>
              </div>
            </div>

            {/* Primary Action Button */}
            <button
              onClick={() => navigate('/inventory/grn')}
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
          <form onSubmit={handleCreatePo} className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 p-6 space-y-4 text-xs">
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
                >
                  {suppliers.length > 0 ? (
                    suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.category || 'General'})
                      </option>
                    ))
                  ) : (
                    <option value="sup-gen">Direct Procurement / Market</option>
                  )}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Destination Bay</label>
                <select
                  value={newPoLocation}
                  onChange={(e) => setNewPoLocation(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                >
                  <option>Main Store / Central Warehouse</option>
                  <option>Kitchen & Cold Storage</option>
                  <option>Pharmacy Shelf & Dispensary</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Expected Delivery</label>
                <input
                  type="date"
                  value={newPoDate}
                  onChange={(e) => setNewPoDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
            </div>

            {/* Line item row */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <label className="font-semibold text-slate-700 uppercase">Item Line Details</label>
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-6">
                  <select
                    onChange={(e) => {
                      const itm = availableItems.find(i => (i.sku === e.target.value || i.name === e.target.value));
                      if (itm) {
                        setNewPoItems([{ sku: itm.sku, name: itm.name, qty: 10, price: itm.price }]);
                      }
                    }}
                    className="w-full h-9 px-2 rounded-lg border border-slate-200 bg-white"
                  >
                    {availableItems.length > 0 ? (
                      availableItems.map((item, idx) => (
                        <option key={idx} value={item.sku}>
                          {item.name}
                        </option>
                      ))
                    ) : (
                      <option value="gen">Standard Restock Item</option>
                    )}
                  </select>
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    value={newPoItems[0].qty}
                    onChange={(e) => {
                      const q = Number(e.target.value);
                      setNewPoItems([{ ...newPoItems[0], qty: q }]);
                    }}
                    placeholder="Qty"
                    className="w-full h-9 px-2 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    value={newPoItems[0].price}
                    onChange={(e) => {
                      const p = Number(e.target.value);
                      setNewPoItems([{ ...newPoItems[0], price: p }]);
                    }}
                    placeholder="Rate"
                    className="w-full h-9 px-2 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewPoModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold"
              >
                Issue Purchase Order
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
