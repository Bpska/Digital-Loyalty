import React, { useEffect, useState } from 'react';
import {
  Boxes,
  Building2,
  CheckCircle,
  Coffee,
  HeartPulse,
  Info,
  Package,
  Pill,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { billingApi } from '@/modules/inventory/api/inventoryApi';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText, isHybridFoodDiningCategory } from '@/shared/utils/businessPanel';

export default function AddItemModal({ isOpen, onClose, onSuccess, setupData, businessPacks = [] }) {
  const { user } = useAuthStore();
  const businessCategory = useMockSessionStore((s) => s.businessCategory) || user?.businessCategory || user?.business?.category || 'CAFE';
  const foodLabel =
    isHybridFoodDiningCategory(businessCategory) && String(businessCategory || '').trim().toUpperCase() !== 'RESTAURANT'
      ? brandFoodPanelText('Café & Restaurant', businessCategory)
      : 'Café / Food';
  const t = (text) => brandFoodPanelText(text, businessCategory);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [activePackTab, setActivePackTab] = useState('COMMON');

  // Form State
  const [name, setName] = useState('');
  const [kind, setKind] = useState('GOODS');
  const [baseUnitId, setBaseUnitId] = useState(setupData?.units?.[0]?.id || '');
  const [categoryId, setCategoryId] = useState('');
  const [taxRateId, setTaxRateId] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [hsnSac, setHsnSac] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [priceIncludesTax, setPriceIncludesTax] = useState(false);
  const [tracksStock, setTracksStock] = useState(true);
  const [sellsByWeight, setSellsByWeight] = useState(false);

  // Opening Stock
  const [openingStock, setOpeningStock] = useState('');
  const [locationId, setLocationId] = useState(setupData?.locations?.[0]?.id || '');

  // Pack-specific fields
  // Restaurant / Cafe
  const [isVeg, setIsVeg] = useState(true);
  const [kitchenStationId, setKitchenStationId] = useState('');

  // Pharmacy
  const [tracksBatches, setTracksBatches] = useState(false);
  const [batchNo, setBatchNo] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [purchaseRate, setPurchaseRate] = useState('');
  const [requiresPrescription, setRequiresPrescription] = useState(false);
  const [drugSchedule, setDrugSchedule] = useState('');

  useEffect(() => {
    if (!baseUnitId && setupData?.units?.length) {
      setBaseUnitId(setupData.units[0].id);
    }
    if (!locationId && setupData?.locations?.length) {
      setLocationId(setupData.locations[0].id);
    }
  }, [setupData, baseUnitId, locationId]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Please enter an item name');
    if (!baseUnitId) return setError('Please select a base unit');

    setBusy(true);
    setError('');

    try {
      const payload = {
        name: name.trim(),
        kind,
        baseUnitId,
        ...(categoryId && { categoryId }),
        ...(taxRateId && { taxRateId }),
        ...(sku.trim() && { sku: sku.trim().toUpperCase() }),
        ...(barcode.trim() && { barcode: barcode.trim() }),
        ...(hsnSac.trim() && { hsnSac: hsnSac.trim() }),
        ...(sellingPrice && { sellingPrice }),
        ...(mrp && { mrp }),
        priceIncludesTax,
        tracksStock: kind === 'SERVICE' ? false : tracksStock,
        sellsByWeight,
        ...(isVeg !== null && { isVeg }),
        ...(kitchenStationId && { kitchenStationId }),
        requiresPrescription,
        ...(drugSchedule.trim() && { drugSchedule: drugSchedule.trim() }),
        tracksBatches,
        tracksExpiry: tracksBatches || !!expiryDate,
        ...(openingStock && Number(openingStock) > 0 && {
          openingStock,
          ...( (locationId || setupData?.locations?.[0]?.id) && { locationId: locationId || setupData?.locations?.[0]?.id } ),
          ...(batchNo.trim() && { batchNo: batchNo.trim() }),
          ...(expiryDate && { expiryDate }),
          ...(purchaseRate && { purchaseRate }),
        }),
      };

      await billingApi.createItem(payload);
      onSuccess?.();
      onClose();
    } catch (err) {
      const apiError = err?.error || err?.response?.data?.error;
      const details = apiError?.details;
      setError(
        (Array.isArray(details) && details.length ? details.join(' ') : apiError?.message) ||
        err?.response?.data?.message ||
        err?.message ||
        'Failed to create item. Check inputs.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-orange-500/10 p-2 text-orange-600">
              <Boxes className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Add New Inventory Item</h2>
              <p className="text-xs text-slate-500">Universal catalogue with industry-specific attributes</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Navigation for Industry Packs */}
        <div className="flex border-b bg-slate-50 px-6 py-2 text-xs font-semibold text-slate-600">
          <button
            type="button"
            onClick={() => setActivePackTab('COMMON')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${activePackTab === 'COMMON' ? 'bg-white text-orange-600 shadow-sm' : 'hover:text-slate-900'}`}
          >
            <Package className="h-4 w-4" /> General & Pricing
          </button>
          <button
            type="button"
            onClick={() => setActivePackTab('STOCK')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${activePackTab === 'STOCK' ? 'bg-white text-orange-600 shadow-sm' : 'hover:text-slate-900'}`}
          >
            <Boxes className="h-4 w-4" /> Stock & Location
          </button>
          <button
            type="button"
            onClick={() => setActivePackTab('CAFE')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${activePackTab === 'CAFE' ? 'bg-white text-orange-600 shadow-sm' : 'hover:text-slate-900'}`}
          >
            <Coffee className="h-4 w-4" /> {foodLabel}
          </button>
          <button
            type="button"
            onClick={() => setActivePackTab('PHARMACY')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${activePackTab === 'PHARMACY' ? 'bg-white text-orange-600 shadow-sm' : 'hover:text-slate-900'}`}
          >
            <Pill className="h-4 w-4" /> Pharmacy / Batches
          </button>
        </div>

        {/* Error notification */}
        {error && (
          <div className="mx-6 mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            <Info className="h-4 w-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto p-6">
          {activePackTab === 'COMMON' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs font-bold">Item Name *</Label>
                  <Input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Masala Chai, Paracetamol 500mg, Cotton T-Shirt"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">Item Kind</Label>
                  <select
                    value={kind}
                    onChange={(e) => {
                      setKind(e.target.value);
                      if (e.target.value === 'SERVICE') setTracksStock(false);
                    }}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="GOODS">Goods / Physical Product</option>
                    <option value="SERVICE">Service (Consultation / Fee)</option>
                    <option value="RECIPE">Recipe Item</option>
                    <option value="ROOM_CHARGE">Room Charge / Minibar</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">Base Unit *</Label>
                  <select
                    value={baseUnitId}
                    onChange={(e) => setBaseUnitId(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                    required
                  >
                    <option value="">Select Unit</option>
                    {setupData?.units?.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">Category</Label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">None / Uncategorized</option>
                    {setupData?.categories?.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">GST Tax Rate</Label>
                  <select
                    value={taxRateId}
                    onChange={(e) => setTaxRateId(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">Exempt / Zero Rated (0%)</option>
                    {setupData?.taxRates?.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({(Number(t.rate) * 100).toFixed(0)}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">Selling Price (₹)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    placeholder="0.00"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">MRP (₹)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={mrp}
                    onChange={(e) => setMrp(e.target.value)}
                    placeholder="0.00"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">SKU Code</Label>
                  <Input
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="Leave empty to auto-generate"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">Barcode</Label>
                  <Input
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="Scan or enter barcode"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">HSN / SAC Code</Label>
                  <Input
                    value={hsnSac}
                    onChange={(e) => setHsnSac(e.target.value)}
                    placeholder="e.g. 1905, 9983"
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="priceIncludesTax"
                    checked={priceIncludesTax}
                    onChange={(e) => setPriceIncludesTax(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                  />
                  <Label htmlFor="priceIncludesTax" className="text-xs font-medium cursor-pointer">
                    Price Includes Tax (Inclusive GST)
                  </Label>
                </div>
              </div>
            </div>
          )}

          {activePackTab === 'STOCK' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-2 sm:col-span-2">
                  <input
                    type="checkbox"
                    id="tracksStock"
                    checked={tracksStock}
                    onChange={(e) => setTracksStock(e.target.checked)}
                    disabled={kind === 'SERVICE'}
                    className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                  />
                  <Label htmlFor="tracksStock" className="text-xs font-bold cursor-pointer">
                    Track Inventory Stock for this item
                  </Label>
                </div>

                {tracksStock && (
                  <>
                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Opening Stock Quantity</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={openingStock}
                        onChange={(e) => setOpeningStock(e.target.value)}
                        placeholder="0"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Stock Location</Label>
                      <select
                        value={locationId}
                        onChange={(e) => setLocationId(e.target.value)}
                        className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                      >
                        {setupData?.locations?.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name} ({l.kind})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2 sm:col-span-2">
                      <input
                        type="checkbox"
                        id="sellsByWeight"
                        checked={sellsByWeight}
                        onChange={(e) => setSellsByWeight(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                      />
                      <Label htmlFor="sellsByWeight" className="text-xs font-medium cursor-pointer">
                        Sold by Weight (Loose Item / Weighing Scale decimal quantity)
                      </Label>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {activePackTab === 'CAFE' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-orange-100 bg-orange-50/50 p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Coffee className="h-4 w-4 text-orange-500" /> {t('Restaurant & Café Attributes')}
                </h3>
                <p className="mt-1 text-xs text-slate-500">Configure kitchen routing and dietary classification</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Dietary Classification</Label>
                  <div className="flex gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-emerald-700 cursor-pointer">
                      <input
                        type="radio"
                        name="isVeg"
                        checked={isVeg === true}
                        onChange={() => setIsVeg(true)}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      🟢 Vegetarian
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-red-700 cursor-pointer">
                      <input
                        type="radio"
                        name="isVeg"
                        checked={isVeg === false}
                        onChange={() => setIsVeg(false)}
                        className="text-red-600 focus:ring-red-500"
                      />
                      🔴 Non-Vegetarian
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activePackTab === 'PHARMACY' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Pill className="h-4 w-4 text-blue-500" /> Pharmacy & Drug Attributes
                </h3>
                <p className="mt-1 text-xs text-slate-500">Enable FEFO batch tracking, expiry dates, and drug schedules</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-2 sm:col-span-2">
                  <input
                    type="checkbox"
                    id="tracksBatches"
                    checked={tracksBatches}
                    onChange={(e) => setTracksBatches(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="tracksBatches" className="text-xs font-bold cursor-pointer">
                    Enable Batch & Expiry Tracking (FEFO)
                  </Label>
                </div>

                <div className="flex items-center gap-2 sm:col-span-2">
                  <input
                    type="checkbox"
                    id="requiresPrescription"
                    checked={requiresPrescription}
                    onChange={(e) => setRequiresPrescription(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="requiresPrescription" className="text-xs font-bold cursor-pointer">
                    Requires Doctor Prescription (Schedule H / H1 / X)
                  </Label>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">Drug Schedule</Label>
                  <select
                    value={drugSchedule}
                    onChange={(e) => setDrugSchedule(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">General (Non-Scheduled)</option>
                    <option value="H">Schedule H</option>
                    <option value="H1">Schedule H1</option>
                    <option value="X">Schedule X</option>
                    <option value="G">Schedule G</option>
                  </select>
                </div>

                {tracksBatches && (
                  <>
                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Opening Batch Number</Label>
                      <Input
                        value={batchNo}
                        onChange={(e) => setBatchNo(e.target.value)}
                        placeholder="e.g. BATCH-2026-01"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Batch Expiry Date</Label>
                      <Input
                        type="date"
                        value={expiryDate}
                        onChange={(e) => setExpiryDate(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Purchase Rate (₹)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={purchaseRate}
                        onChange={(e) => setPurchaseRate(e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="mt-8 flex items-center justify-end gap-3 border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy} className="bg-orange-500 font-bold hover:bg-orange-600">
              {busy ? 'Creating Item…' : 'Save Item'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
