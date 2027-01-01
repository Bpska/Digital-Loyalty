import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  FileCheck,
  Truck,
  Building2,
  ReceiptIndianRupee as Receipt,
  Barcode,
  Printer,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Save,
  ShieldCheck,
  ChevronRight,
  Info,
  Loader2,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import { billingApi } from '@/modules/inventory/api/inventoryApi';

export default function GoodsReceiptPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const linkedPoId = searchParams.get('poId');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [printLabels, setPrintLabels] = useState(false);

  // Setup data
  const [locations, setLocations] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [catalogueItems, setCatalogueItems] = useState([]);

  // GRN Form Header
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [grnNo, setGrnNo] = useState(() => `GRN-${Date.now().toString().slice(-6)}`);
  const [poRef, setPoRef] = useState(linkedPoId ? `PO-${linkedPoId.slice(0, 8)}` : 'DIRECT');
  const [vendorInvoiceNo, setVendorInvoiceNo] = useState('');
  const [receivedDate, setReceivedDate] = useState(() => new Date().toISOString().slice(0, 10));

  // GRN Line Items
  const [grnItems, setGrnItems] = useState([]);

  useEffect(() => {
    async function init() {
      setLoading(true);
      setErrorMessage('');
      try {
        const [setupRes, supRes, itemsRes] = await Promise.all([
          billingApi.getCatalogueSetup(),
          billingApi.getSuppliers(),
          billingApi.getCatalogueItems(),
        ]);

        const locs = setupRes?.locations || [];
        setLocations(locs);
        if (locs.length > 0) {
          setSelectedLocationId(locs[0].id);
        }

        const sups = Array.isArray(supRes) ? supRes : (supRes?.data || []);
        setSuppliers(sups);
        if (sups.length > 0) {
          setSelectedSupplierId(sups[0].id);
        }

        const rawItems = Array.isArray(itemsRes) ? itemsRes : (itemsRes?.data || itemsRes?.items || []);
        setCatalogueItems(rawItems);

        // If coming with a linked poId, load that real PO
        if (linkedPoId) {
          try {
            const po = await billingApi.getPurchaseOrder(linkedPoId);
            if (po) {
              setPoRef(po.orderNo || `PO-${po.id.slice(0, 8)}`);
              if (po.supplierId) setSelectedSupplierId(po.supplierId);

              const lines = (po.lines || []).map((l) => {
                const remQty = Math.max(0, Number(l.orderedQty || 0) - Number(l.receivedQty || 0));
                return {
                  id: l.id,
                  variantId: l.variantId,
                  purchaseOrderLineId: l.id,
                  name: l.itemName || 'Item',
                  sku: l.sku || 'SKU',
                  orderedQty: Number(l.orderedQty || 0),
                  receivedQty: remQty > 0 ? remQty : Number(l.orderedQty || 0),
                  freeQty: 0,
                  batchNo: '',
                  expDate: '',
                  purchaseRate: Number(l.unitCost || 0),
                  mrp: Number(l.unitCost || 0) * 1.25,
                  discPercent: 0,
                  gstPercent: Number(l.taxRate || 12),
                };
              });

              if (lines.length > 0) {
                setGrnItems(lines);
                setLoading(false);
                return;
              }
            }
          } catch (poErr) {
            console.warn('Could not load linked PO:', poErr);
          }
        }

        // Default empty or single item if no PO
        if (rawItems.length > 0) {
          const item = rawItems[0];
          const v = item.variants?.[0];
          const cost = Number(v?.prices?.[0]?.price || item.mrp || 100);
          setGrnItems([
            {
              id: item.id,
              variantId: v?.id || item.id,
              name: item.name,
              sku: v?.sku || item.shortName || 'SKU',
              orderedQty: 10,
              receivedQty: 10,
              freeQty: 0,
              batchNo: '',
              expDate: '',
              purchaseRate: cost,
              mrp: Number(item.mrp || cost * 1.25),
              discPercent: 0,
              gstPercent: 12,
            }
          ]);
        }
      } catch (err) {
        console.error('Failed to initialize GRN page:', err);
        setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to initialize Goods Receipt.');
      } finally {
        setLoading(false);
      }
    }

    init();
  }, [linkedPoId]);

  const handleItemChange = (index, field, value) => {
    setGrnItems(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      if (field === 'variantId') {
        const item = catalogueItems.find(it => it.variants?.some(v => v.id === value) || it.id === value);
        if (item) {
          const v = item.variants?.find(v => v.id === value) || item.variants?.[0];
          const cost = Number(v?.prices?.[0]?.price || item.mrp || 100);
          updated[index].name = item.name;
          updated[index].sku = v?.sku || item.shortName || 'SKU';
          updated[index].purchaseRate = cost;
          updated[index].mrp = Number(item.mrp || cost * 1.25);
        }
      }
      return updated;
    });
  };

  const handleAddLine = () => {
    if (catalogueItems.length === 0) return;
    const item = catalogueItems[0];
    const v = item.variants?.[0];
    const cost = Number(v?.prices?.[0]?.price || item.mrp || 100);
    setGrnItems(prev => [
      ...prev,
      {
        id: item.id,
        variantId: v?.id || item.id,
        name: item.name,
        sku: v?.sku || item.shortName || 'SKU',
        orderedQty: 10,
        receivedQty: 10,
        freeQty: 0,
        batchNo: '',
        expDate: '',
        purchaseRate: cost,
        mrp: Number(item.mrp || cost * 1.25),
        discPercent: 0,
        gstPercent: 12,
      }
    ]);
  };

  const handleRemoveLine = (idx) => {
    setGrnItems(prev => prev.filter((_, i) => i !== idx));
  };

  const totals = useMemo(() => {
    let gross = 0;
    let units = 0;
    grnItems.forEach(i => {
      const qty = Number(i.receivedQty || 0);
      const free = Number(i.freeQty || 0);
      const rate = Number(i.purchaseRate || 0);
      const disc = Number(i.discPercent || 0);
      const eff = rate * (1 - disc / 100);
      const taxRate = Number(i.gstPercent || 12);
      const lineNet = qty * eff * (1 + taxRate / 100);
      gross += lineNet;
      units += (qty + free);
    });
    const taxable = gross / 1.12;
    return {
      gross,
      taxable,
      cgst: (gross - taxable) / 2,
      sgst: (gross - taxable) / 2,
      totalUnits: units,
    };
  }, [grnItems]);

  const handleAcceptGrn = async (e) => {
    e.preventDefault();
    if (!selectedLocationId) {
      setErrorMessage('Please select a storage location.');
      return;
    }
    if (!selectedSupplierId) {
      setErrorMessage('Please select a supplier.');
      return;
    }
    if (grnItems.length === 0) {
      setErrorMessage('Please add at least one received item.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      const payload = {
        supplierId: selectedSupplierId,
        purchaseOrderId: linkedPoId || undefined,
        locationId: selectedLocationId,
        grnNo: grnNo.trim() || undefined,
        supplierDocumentNo: vendorInvoiceNo.trim() || undefined,
        receivedAt: receivedDate,
        lines: grnItems.map(item => ({
          variantId: item.variantId,
          purchaseOrderLineId: item.purchaseOrderLineId || undefined,
          receivedQty: String(item.receivedQty || 0),
          freeQty: item.freeQty ? String(item.freeQty) : undefined,
          unitCost: String(item.purchaseRate || 0),
          mrp: item.mrp ? String(item.mrp) : undefined,
          batchNo: item.batchNo?.trim() || undefined,
          expiryDate: item.expDate || undefined,
        })),
      };

      await billingApi.createGoodsReceipt(payload);

      setSuccessToast(true);
      setTimeout(() => {
        navigate('/inventory/stock');
      }, 1500);
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'GRN acceptance failed');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSupplierObj = useMemo(() => {
    return suppliers.find(s => s.id === selectedSupplierId) || null;
  }, [suppliers, selectedSupplierId]);

  return (
    <div className="owner-page-container w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <button
            onClick={() => navigate('/inventory/purchases')}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-teal-700 font-semibold uppercase tracking-wider mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Purchase Orders</span>
          </button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Goods Receipt Note (GRN) — {poRef}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-xs font-semibold">
              Inward Verification
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Receive physical inventory, verify batches, manufacturing/expiry dates, and post directly to active stock balances.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium cursor-pointer shadow-sm">
            <input
              type="checkbox"
              checked={printLabels}
              onChange={(e) => setPrintLabels(e.target.checked)}
              className="rounded text-teal-600 accent-teal-600"
            />
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Print Labels</span>
          </label>

          <button
            onClick={handleAcceptGrn}
            disabled={submitting || successToast || grnItems.length === 0}
            className="px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>{successToast ? 'Pushed to Active Stock!' : 'Accept GRN & Push Stock'}</span>
          </button>
        </div>
      </div>

      {/* Success Notification */}
      {successToast && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between shadow-sm animate-in slide-in-from-top">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>GRN #{grnNo} accepted! {totals.totalUnits} units pushed to live stock balances.</span>
          </div>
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

      {/* Primary GRN Header Form */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 text-xs">
        <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 uppercase tracking-wider text-teal-800">
          Inbound Consignment Information
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 uppercase">Vendor / Supplier *</label>
            <select
              value={selectedSupplierId}
              onChange={(e) => setSelectedSupplierId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.category || 'General'})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 uppercase">Storage Location *</label>
            <select
              value={selectedLocationId}
              onChange={(e) => setSelectedLocationId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 uppercase">Vendor Invoice #</label>
            <input
              type="text"
              value={vendorInvoiceNo}
              onChange={(e) => setVendorInvoiceNo(e.target.value)}
              placeholder="e.g. INV-2026-001"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 uppercase">Received Date</label>
            <input
              type="date"
              value={receivedDate}
              onChange={(e) => setReceivedDate(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200"
            />
          </div>
        </div>

        {selectedSupplierObj?.gstin && (
          <div className="flex items-center gap-3 text-slate-500 pt-1">
            <span>Supplier GSTIN: <strong className="font-mono text-slate-800">{selectedSupplierObj.gstin}</strong></span>
            {selectedSupplierObj.contactPerson && (
              <span>Contact: <strong className="text-slate-800">{selectedSupplierObj.contactPerson}</strong></span>
            )}
          </div>
        )}
      </div>

      {/* Items Inward Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Line Items & Physical Verification</h3>
            <p className="text-slate-500 text-[11px]">Enter batch numbers, expiry dates, landed costs, and quantities received.</p>
          </div>
          <button
            type="button"
            onClick={handleAddLine}
            className="px-3 py-1.5 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Received Item
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-teal-600 mb-2" />
            <p>Loading items...</p>
          </div>
        ) : grnItems.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <p>No items added yet. Click "+ Add Received Item" to begin inward verification.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                  <th className="px-3 py-2.5">Item Name / Variant</th>
                  <th className="px-3 py-2.5 w-24">Recv Qty</th>
                  <th className="px-3 py-2.5 w-20">Free Qty</th>
                  <th className="px-3 py-2.5 w-32">Batch No</th>
                  <th className="px-3 py-2.5 w-32">Expiry Date</th>
                  <th className="px-3 py-2.5 w-28 text-right">Unit Rate (₹)</th>
                  <th className="px-3 py-2.5 w-28 text-right">MRP (₹)</th>
                  <th className="px-3 py-2.5 w-12 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {grnItems.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    <td className="px-3 py-2">
                      <select
                        value={item.variantId}
                        onChange={(e) => handleItemChange(idx, 'variantId', e.target.value)}
                        className="w-full h-8 px-2 rounded border border-slate-200 bg-white font-semibold text-xs text-slate-800"
                      >
                        {catalogueItems.map((it) => {
                          const v = it.variants?.[0];
                          return (
                            <option key={v?.id || it.id} value={v?.id || it.id}>
                              {it.name} ({v?.sku || 'SKU'})
                            </option>
                          );
                        })}
                      </select>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        SKU: {item.sku}
                      </div>
                    </td>

                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="1"
                        value={item.receivedQty}
                        onChange={(e) => handleItemChange(idx, 'receivedQty', e.target.value)}
                        className="w-full h-8 px-2 rounded border border-slate-200 font-mono text-center font-bold text-slate-900"
                      />
                    </td>

                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="0"
                        value={item.freeQty}
                        onChange={(e) => handleItemChange(idx, 'freeQty', e.target.value)}
                        className="w-full h-8 px-2 rounded border border-slate-200 font-mono text-center text-slate-600"
                      />
                    </td>

                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={item.batchNo}
                        onChange={(e) => handleItemChange(idx, 'batchNo', e.target.value)}
                        placeholder="LOT-2026-X"
                        className="w-full h-8 px-2 rounded border border-slate-200 font-mono text-xs uppercase"
                      />
                    </td>

                    <td className="px-3 py-2">
                      <input
                        type="date"
                        value={item.expDate}
                        onChange={(e) => handleItemChange(idx, 'expDate', e.target.value)}
                        className="w-full h-8 px-2 rounded border border-slate-200 text-xs"
                      />
                    </td>

                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        step="0.01"
                        value={item.purchaseRate}
                        onChange={(e) => handleItemChange(idx, 'purchaseRate', e.target.value)}
                        className="w-full h-8 px-2 rounded border border-slate-200 font-mono text-right font-medium"
                      />
                    </td>

                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        step="0.01"
                        value={item.mrp}
                        onChange={(e) => handleItemChange(idx, 'mrp', e.target.value)}
                        className="w-full h-8 px-2 rounded border border-slate-200 font-mono text-right"
                      />
                    </td>

                    <td className="px-3 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Remove line"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Totals Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100 bg-slate-50 p-4 rounded-xl">
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <div>Total Units: <strong className="text-slate-900 font-bold">{totals.totalUnits}</strong></div>
            <div>Taxable: <strong className="text-slate-900 font-mono">₹{totals.taxable.toFixed(2)}</strong></div>
            <div>GST: <strong className="text-slate-900 font-mono">₹{(totals.cgst + totals.sgst).toFixed(2)}</strong></div>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-500 uppercase font-semibold">Total Inward Value:</span>
            <div className="text-xl font-bold font-mono text-teal-900">
              ₹{totals.gross.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
