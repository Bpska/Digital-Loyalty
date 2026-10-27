import React, { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Boxes, Info, X } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { billingApi } from '@/modules/inventory/api/inventoryApi';

export default function StockAdjustmentModal({ isOpen, onClose, onSuccess, item, setupData }) {
  const [mode, setMode] = useState('RECEIVE'); // 'RECEIVE' | 'ADJUST'
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const variant = item?.variants?.[0];
  const [locationId, setLocationId] = useState(setupData?.locations?.[0]?.id || '');
  const [qty, setQty] = useState('1');
  const [reason, setReason] = useState('Physical stock count correction');
  const [movementType, setMovementType] = useState('ADJUSTMENT'); // 'ADJUSTMENT' | 'WASTAGE' | 'COUNT_VARIANCE'

  // Stock intake / batch fields
  const [unitCost, setUnitCost] = useState('');
  const [batchNo, setBatchNo] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  if (!isOpen || !item) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const resolvedVariantId = variant?.id || item.id;
    if (!resolvedVariantId) return setError('Item variant not found');
    const targetLocationId = locationId || setupData?.locations?.[0]?.id;
    if (!targetLocationId) return setError('Please select a stock location');

    setBusy(true);
    setError('');

    try {
      if (mode === 'RECEIVE') {
        if (Number(qty) <= 0) throw new Error('Quantity must be greater than 0');
        await billingApi.receiveStock({
          locationId: targetLocationId,
          variantId: resolvedVariantId,
          qty: String(qty),
          ...(unitCost && { unitCost: String(unitCost) }),
          ...(batchNo.trim() && { batchNo: batchNo.trim() }),
          ...(expiryDate && { expiryDate }),
        });
      } else {
        await billingApi.adjustStock({
          locationId: targetLocationId,
          variantId: resolvedVariantId,
          qtyDelta: String(qty),
          movementType,
          reason: reason.trim() || 'Manual stock adjustment',
        });
      }

      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to update stock');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="flex w-full max-w-lg flex-col rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {mode === 'RECEIVE' ? 'Receive Stock (Inward)' : 'Adjust Stock (Correction / Wastage)'}
            </h2>
            <p className="text-xs text-slate-500 font-medium">Item: {item.name} ({variant?.sku || 'Default'})</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 border-b bg-slate-50 p-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode('RECEIVE')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${mode === 'RECEIVE' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
          >
            <ArrowDownRight className="h-4 w-4 text-emerald-600" /> Receive Stock
          </button>
          <button
            type="button"
            onClick={() => setMode('ADJUST')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${mode === 'ADJUST' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
          >
            <ArrowUpRight className="h-4 w-4 text-orange-600" /> Adjust Stock
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            <Info className="h-4 w-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="space-y-1">
            <Label className="text-xs font-bold">Stock Location *</Label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
              required
            >
              {setupData?.locations?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.kind})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold">
              {mode === 'RECEIVE' ? 'Inward Quantity *' : 'Quantity Delta (+ to add, - to deduct) *'}
            </Label>
            <Input
              type="number"
              step="0.0001"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="e.g. 10 or -2"
              required
            />
          </div>

          {mode === 'RECEIVE' ? (
            <>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Purchase Unit Cost (₹)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                  placeholder="0.00"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Batch Number</Label>
                  <Input
                    value={batchNo}
                    onChange={(e) => setBatchNo(e.target.value)}
                    placeholder="Batch / Lot #"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Expiry Date</Label>
                  <Input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Movement Reason Type</Label>
                <select
                  value={movementType}
                  onChange={(e) => setMovementType(e.target.value)}
                  className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="ADJUSTMENT">Stock Correction / Recount</option>
                  <option value="WASTAGE">Damage / Wastage / Spoilage</option>
                  <option value="COUNT_VARIANCE">Audit Count Variance</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Reason Note *</Label>
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Detailed justification for ledger audit"
                  required
                />
              </div>
            </>
          )}

          <div className="mt-6 flex items-center justify-end gap-3 border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy}
              className={mode === 'RECEIVE' ? 'bg-emerald-600 font-bold hover:bg-emerald-700' : 'bg-orange-500 font-bold hover:bg-orange-600'}
            >
              {busy ? 'Saving...' : mode === 'RECEIVE' ? 'Confirm Inward' : 'Apply Adjustment'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
