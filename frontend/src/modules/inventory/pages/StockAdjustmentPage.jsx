import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  SlidersHorizontal,
  ArrowLeft,
  Warehouse,
  History,
  CheckCircle2,
  AlertTriangle,
  FileText,
  IndianRupee as DollarSign,
  TrendingDown,
  TrendingUp,
  PackageCheck,
  PackagePlus,
  Loader2,
  AlertCircle,
  X
} from 'lucide-react';
import { billingApi } from '@/modules/inventory/api/inventoryApi';

export default function StockAdjustmentPage() {
  const navigate = useNavigate();

  // Mode: 'ADJUST' (Count/Wastage) vs 'RECEIVE' (Add Stock/Purchase)
  const [actionType, setActionType] = useState('RECEIVE'); // 'RECEIVE' | 'ADJUST'

  // Items and Locations
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successToast, setSuccessToast] = useState(false);

  // Adjustment form fields
  const [reasonCode, setReasonCode] = useState('Physical Audit Variance');
  const [adjustmentMode, setAdjustmentMode] = useState('DELTA'); // 'DELTA' | 'NEW_COUNT'
  const [newCount, setNewCount] = useState(0);
  const [deltaQty, setDeltaQty] = useState(10);
  const [notes, setNotes] = useState('Stock verification update.');

  // Inward / Receive stock fields
  const [receiveQty, setReceiveQty] = useState('20');
  const [unitCost, setUnitCost] = useState('');
  const [batchNo, setBatchNo] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  // Local activity log
  const [adjustmentsLog, setAdjustmentsLog] = useState([]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [itemsRes, setupRes] = await Promise.all([
          billingApi.getCatalogueItems(),
          billingApi.getCatalogueSetup()
        ]);

        const rawLocations = setupRes?.locations || [];
        setLocations(rawLocations);
        if (rawLocations.length > 0) {
          setSelectedLocationId(rawLocations[0].id);
        }

        const rawItems = Array.isArray(itemsRes) ? itemsRes : (itemsRes?.data || itemsRes?.items || []);
        if (rawItems && rawItems.length > 0) {
          const formatted = rawItems.map((item) => {
            const variant = item.variants?.[0];
            const onHand = variant?.balances?.reduce((sum, b) => sum + Number(b.onHand || 0), 0) || 0;
            const cost = Number(variant?.prices?.[0]?.price || item.mrp || 0);

            return {
              id: item.id,
              variantId: variant?.id || item.id,
              name: item.name,
              sku: variant?.sku || item.shortName || item.id.slice(0, 8),
              category: item.category?.name || item.kind || 'General',
              locationId: variant?.balances?.[0]?.locationId || rawLocations[0]?.id || '',
              location: rawLocations.find(l => l.id === variant?.balances?.[0]?.locationId)?.name || 'Main Store',
              onHand,
              avgUnitCost: cost,
              uom: item.baseUnit?.code || item.baseUnit?.name || 'PCS',
              batches: variant?.balances?.filter(b => b.batch).map(b => ({
                batchNo: b.batch.batchNo,
                onHand: Number(b.onHand || 0)
              })) || []
            };
          });

          setItems(formatted);
          if (formatted.length > 0) {
            setSelectedItemId(formatted[0].id);
            setNewCount(formatted[0].onHand);
            if (formatted[0].avgUnitCost) {
              setUnitCost(String(formatted[0].avgUnitCost));
            }
          }
        }
      } catch (e) {
        console.warn('Could not load items for adjustment:', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const currentItem = items.find((i) => i.id === selectedItemId) || items[0] || {
    id: '',
    variantId: '',
    name: 'No items found',
    sku: 'N/A',
    onHand: 0,
    avgUnitCost: 0,
    uom: 'PCS',
    batches: []
  };

  // Calculated values for Adjust mode
  const effectiveDelta = adjustmentMode === 'NEW_COUNT' 
    ? Number(newCount) - currentItem.onHand 
    : Number(deltaQty);

  const resultingQty = adjustmentMode === 'NEW_COUNT'
    ? Number(newCount)
    : currentItem.onHand + Number(deltaQty);

  const valueImpact = effectiveDelta * (currentItem.avgUnitCost || 0);

  // Form Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentItem.variantId) {
      setErrorMessage('Please select a valid item to update');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      if (actionType === 'RECEIVE') {
        if (!receiveQty || Number(receiveQty) <= 0) {
          throw new Error('Please enter a valid stock quantity greater than 0');
        }

        const res = await billingApi.receiveStock({
          variantId: currentItem.variantId,
          locationId: selectedLocationId || currentItem.locationId || undefined,
          qty: String(receiveQty),
          ...(unitCost && { unitCost: String(unitCost) }),
          ...(batchNo.trim() && { batchNo: batchNo.trim() }),
          ...(expiryDate && { expiryDate })
        });

        const newOnHand = res?.balance?.onHand !== undefined ? Number(res.balance.onHand) : currentItem.onHand + Number(receiveQty);

        // Update local item onHand
        setItems(prev => prev.map(i => i.id === currentItem.id ? { ...i, onHand: newOnHand } : i));

        const logEntry = {
          id: `RCV-${Date.now().toString().slice(-4)}`,
          type: 'RECEIVE',
          date: 'Just Now',
          itemName: currentItem.name,
          sku: currentItem.sku,
          location: locations.find(l => l.id === selectedLocationId)?.name || 'Main Store',
          reason: 'Inward Stock Purchase',
          previousQty: currentItem.onHand,
          adjustedQty: newOnHand,
          delta: Number(receiveQty),
          uom: currentItem.uom,
          unitCost: unitCost || currentItem.avgUnitCost,
          notes: batchNo ? `Batch #${batchNo}` : 'Direct Receipt'
        };

        setAdjustmentsLog(prev => [logEntry, ...prev]);
      } else {
        // ADJUST MODE
        const res = await billingApi.adjustStock({
          variantId: currentItem.variantId,
          locationId: selectedLocationId || currentItem.locationId || undefined,
          qtyDelta: String(effectiveDelta),
          movementType: effectiveDelta < 0 ? 'WASTAGE' : 'ADJUSTMENT',
          reason: `${reasonCode}: ${notes || 'Reconciliation'}`
        });

        const newOnHand = res?.balance?.onHand !== undefined ? Number(res.balance.onHand) : resultingQty;

        // Update local item onHand
        setItems(prev => prev.map(i => i.id === currentItem.id ? { ...i, onHand: newOnHand } : i));

        const logEntry = {
          id: `ADJ-${Date.now().toString().slice(-4)}`,
          type: 'ADJUST',
          date: 'Just Now',
          itemName: currentItem.name,
          sku: currentItem.sku,
          location: locations.find(l => l.id === selectedLocationId)?.name || 'Main Store',
          reason: reasonCode,
          previousQty: currentItem.onHand,
          adjustedQty: newOnHand,
          delta: effectiveDelta,
          uom: currentItem.uom,
          unitCost: currentItem.avgUnitCost,
          notes: notes || 'Manual audit entry'
        };

        setAdjustmentsLog(prev => [logEntry, ...prev]);
      }

      setSuccessToast(true);
      setTimeout(() => setSuccessToast(false), 4000);
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="owner-page-container w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <button
            onClick={() => navigate('/inventory/stock')}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-teal-700 font-semibold uppercase tracking-wider mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Stock Overview</span>
          </button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Stock Inward & Reconciliation
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-xs font-semibold">
              Live Stock Ledger
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Add new incoming stock batches or adjust on-hand counts for shrinkage, damages, and audit discrepancies.
          </p>
        </div>
      </div>

      {/* Success Notification */}
      {successToast && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between shadow-sm animate-in slide-in-from-top">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Stock transaction committed successfully to the warehouse ledger!</span>
          </div>
          <button onClick={() => setSuccessToast(false)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Alert */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2 text-sm font-medium">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage('')} className="text-xs font-bold text-rose-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Form on Left, Audit History on Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Adjustment / Receive Form (5 of 12) */}
        <form onSubmit={handleSubmit} className="xl:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          {/* Operation Selector Pill */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg text-xs font-bold">
            <button
              type="button"
              onClick={() => setActionType('RECEIVE')}
              className={`py-2 rounded-md transition-all flex items-center justify-center gap-1.5 ${
                actionType === 'RECEIVE' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PackagePlus className="w-4 h-4 text-emerald-600" />
              <span>+ Add Stock (Inward)</span>
            </button>
            <button
              type="button"
              onClick={() => setActionType('ADJUST')}
              className={`py-2 rounded-md transition-all flex items-center justify-center gap-1.5 ${
                actionType === 'ADJUST' ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 text-teal-600" />
              <span>Adjust / Audit Count</span>
            </button>
          </div>

          {/* Item Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase">
              Select Item <span className="text-rose-500">*</span>
            </label>
            <select
              value={selectedItemId}
              onChange={(e) => {
                setSelectedItemId(e.target.value);
                const item = items.find(i => i.id === e.target.value);
                if (item) {
                  setNewCount(item.onHand);
                  setDeltaQty(10);
                  if (item.avgUnitCost) setUnitCost(String(item.avgUnitCost));
                }
              }}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-teal-600 bg-white"
            >
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.sku}) — Current: {item.onHand} {item.uom}
                </option>
              ))}
            </select>
          </div>

          {/* Current System Stock Badge */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-500">Current Balance:</span>
              <div className="font-bold text-slate-900 text-sm mt-0.5">
                {currentItem.onHand} {currentItem.uom}
              </div>
            </div>
            <div className="text-right">
              <span className="text-slate-500">Target Warehouse:</span>
              <div className="font-semibold text-teal-800 mt-0.5">
                {locations.find(l => l.id === selectedLocationId)?.name || 'Main Store'}
              </div>
            </div>
          </div>

          {/* Target Location Select */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase">
              Storage Location
            </label>
            <select
              value={selectedLocationId}
              onChange={(e) => setSelectedLocationId(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>

          {/* FIELDS FOR RECEIVE (ADD STOCK) */}
          {actionType === 'RECEIVE' ? (
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 uppercase">
                  Quantity to Add <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0.001"
                    step="any"
                    value={receiveQty}
                    onChange={(e) => setReceiveQty(e.target.value)}
                    placeholder="e.g. 50"
                    className="w-full h-10 px-3.5 rounded-lg border border-emerald-300 bg-emerald-50/20 text-sm font-mono font-bold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    required
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-500">
                    {currentItem.uom}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Purchase Rate (₹)</label>
                  <input
                    type="number"
                    step="any"
                    value={unitCost}
                    onChange={(e) => setUnitCost(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Batch / Lot No.</label>
                  <input
                    type="text"
                    value={batchNo}
                    onChange={(e) => setBatchNo(e.target.value)}
                    placeholder="e.g. LOT-2026-03"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Expiry Date (Optional)</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
                />
              </div>
            </div>
          ) : (
            /* FIELDS FOR ADJUST */
            <div className="space-y-4 pt-2 border-t border-slate-100">
              {/* Reason Code */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Adjustment Reason <span className="text-rose-500">*</span>
                </label>
                <select
                  value={reasonCode}
                  onChange={(e) => setReasonCode(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-teal-600 bg-white font-medium"
                >
                  <option>Physical Audit Variance</option>
                  <option>Kitchen Wastage / Spoilage</option>
                  <option>Breakage / Physical Damage</option>
                  <option>Theft / Shrinkage</option>
                  <option>Expired / Disposed</option>
                  <option>Supplier Shortage / Discrepancy</option>
                </select>
              </div>

              {/* Mode Tabs */}
              <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setAdjustmentMode('DELTA')}
                  className={`flex-1 py-1.5 rounded-md transition-all ${
                    adjustmentMode === 'DELTA' ? 'bg-white shadow text-slate-900' : 'text-slate-600'
                  }`}
                >
                  Delta (± Qty)
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustmentMode('NEW_COUNT')}
                  className={`flex-1 py-1.5 rounded-md transition-all ${
                    adjustmentMode === 'NEW_COUNT' ? 'bg-white shadow text-slate-900' : 'text-slate-600'
                  }`}
                >
                  Exact New Count
                </button>
              </div>

              {adjustmentMode === 'DELTA' ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Quantity Adjustment (±)</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="any"
                      value={deltaQty}
                      onChange={(e) => setDeltaQty(Number(e.target.value))}
                      className="w-full h-10 px-3.5 rounded-lg border border-slate-200 font-mono text-sm font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-teal-600"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-semibold">{currentItem.uom}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Physical Stock Count Found</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={newCount}
                      onChange={(e) => setNewCount(Number(e.target.value))}
                      className="w-full h-10 px-3.5 rounded-lg border border-teal-300 font-mono text-sm font-bold text-teal-900 bg-teal-50/20 focus:outline-none focus:ring-1 focus:ring-teal-600"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-semibold">{currentItem.uom}</span>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Audit Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Month-end count"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Posting Transaction...</span>
              </>
            ) : actionType === 'RECEIVE' ? (
              <>
                <PackagePlus className="w-4 h-4" />
                <span>Confirm & Inward Stock (+{receiveQty || 0} {currentItem.uom})</span>
              </>
            ) : (
              <>
                <PackageCheck className="w-4 h-4" />
                <span>Commit Stock Adjustment</span>
              </>
            )}
          </button>
        </form>

        {/* Audit Log / History on Right (7 of 12) */}
        <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-teal-700" />
              <h2 className="font-bold text-slate-900 text-base">Recent Stock Operations</h2>
            </div>
            <span className="text-xs text-slate-400 font-mono">Real-time ledger entries</span>
          </div>

          {adjustmentsLog.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-2">
              <Warehouse className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-600">No stock adjustments posted in this session.</p>
              <p className="text-xs text-slate-400">Use the form on the left to add stock or reconcile balances.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg overflow-hidden">
              {adjustmentsLog.map((log) => (
                <div key={log.id} className="p-4 bg-white flex items-center justify-between text-xs hover:bg-slate-50 transition-colors">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.type === 'RECEIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-teal-100 text-teal-800'
                      }`}>
                        {log.id}
                      </span>
                      <strong className="text-slate-900 text-sm">{log.itemName}</strong>
                      <span className="text-slate-400 font-mono">({log.sku})</span>
                    </div>
                    <div className="text-slate-500">
                      Reason: <strong className="text-slate-700">{log.reason}</strong> • {log.notes}
                    </div>
                  </div>

                  <div className="text-right space-y-0.5">
                    <div className={`font-mono text-sm font-bold ${log.delta >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {log.delta >= 0 ? `+${log.delta}` : log.delta} {log.uom}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      New Total: <strong className="text-slate-800">{log.adjustedQty} {log.uom}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
