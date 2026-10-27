import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Soup,
  Wrench,
  Hotel,
  CheckCircle2,
  Save,
  ArrowLeft,
  Sparkles,
  Barcode,
  Percent,
  TrendingUp,
  Boxes,
  Pill,
  UtensilsCrossed,
  Eye,
  Info,
  Warehouse,
  AlertCircle,
  Calendar,
  Layers,
  Loader2
} from 'lucide-react';
import { billingApi } from '@/modules/inventory/api/inventoryApi';

export default function AddItemPage() {
  const navigate = useNavigate();

  // Loading and Setup Data
  const [loadingSetup, setLoadingSetup] = useState(true);
  const [setupData, setSetupData] = useState({
    units: [],
    categories: [],
    locations: [],
    taxRates: []
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Form State
  const [itemType, setItemType] = useState('GOODS'); // GOODS | RECIPE | SERVICE | ROOM_CHARGE
  const [itemName, setItemName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [baseUnitId, setBaseUnitId] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');

  // Pricing & Tax
  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [taxRateId, setTaxRateId] = useState('');
  const [gstPercent, setGstPercent] = useState(5);
  const [hsnCode, setHsnCode] = useState('');
  const [priceIncludesTax, setPriceIncludesTax] = useState(true);

  // Inventory & Stock Controls
  const [tracksStock, setTracksStock] = useState(true);
  const [locationId, setLocationId] = useState('');
  const [openingStock, setOpeningStock] = useState('');
  const [tracksBatches, setTracksBatches] = useState(false);
  const [batchNo, setBatchNo] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  // Vertical specific
  const [foodDiet, setFoodDiet] = useState('VEG'); // VEG | NON_VEG | NONE
  const [requiresRx, setRequiresRx] = useState(false);

  // Fetch Catalogue Setup
  useEffect(() => {
    async function fetchSetup() {
      setLoadingSetup(true);
      try {
        const setup = await billingApi.getCatalogueSetup();
        if (setup) {
          setSetupData({
            units: setup.units || [],
            categories: setup.categories || [],
            locations: setup.locations || [],
            taxRates: setup.taxRates || []
          });

          // Set defaults
          if (setup.units?.length > 0) {
            setBaseUnitId(setup.units[0].id);
          }
          if (setup.locations?.length > 0) {
            setLocationId(setup.locations[0].id);
          }
          if (setup.categories?.length > 0) {
            setCategoryId(setup.categories[0].id);
          }
          if (setup.taxRates?.length > 0) {
            const defaultTax = setup.taxRates.find(t => Number(t.rate) === 5) || setup.taxRates[0];
            setTaxRateId(defaultTax.id);
            setGstPercent(Number(defaultTax.rate || 0));
          }
        }
      } catch (err) {
        console.warn('Failed to load setup:', err);
      } finally {
        setLoadingSetup(false);
      }
    }
    fetchSetup();
  }, []);

  // Handle tax rate selection
  const handleTaxChange = (rateId) => {
    setTaxRateId(rateId);
    const selected = setupData.taxRates.find(t => t.id === rateId);
    if (selected) {
      setGstPercent(Number(selected.rate || 0));
    }
  };

  // Profit & Margin calculations
  const { grossProfit, grossMarginPercent, taxAmount, netRevenue } = useMemo(() => {
    const cp = Number(costPrice) || 0;
    const sp = Number(sellingPrice) || 0;
    const gst = Number(gstPercent) || 0;

    let base = sp;
    let tax = 0;
    if (priceIncludesTax) {
      base = sp / (1 + gst / 100);
      tax = sp - base;
    } else {
      tax = sp * (gst / 100);
      base = sp;
    }

    const profit = base - cp;
    const margin = base > 0 ? (profit / base) * 100 : 0;

    return {
      grossProfit: profit,
      grossMarginPercent: margin,
      taxAmount: tax,
      netRevenue: base
    };
  }, [costPrice, sellingPrice, gstPercent, priceIncludesTax]);

  const selectedUnit = useMemo(() => {
    return setupData.units.find(u => u.id === baseUnitId)?.code || 'PCS';
  }, [setupData.units, baseUnitId]);

  const selectedCategoryName = useMemo(() => {
    return setupData.categories.find(c => c.id === categoryId)?.name || 'General';
  }, [setupData.categories, categoryId]);

  // Form Submit (Save Item & Add Opening Stock)
  const handleSave = async (e) => {
    e.preventDefault();
    if (!itemName.trim()) {
      setErrorMessage('Item title is required.');
      return;
    }
    if (!baseUnitId) {
      setErrorMessage('Please select a base unit of measure.');
      return;
    }
    if (!sellingPrice || Number(sellingPrice) < 0) {
      setErrorMessage('Please enter a valid selling price.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const payload = {
        name: itemName.trim(),
        kind: itemType,
        baseUnitId,
        ...(categoryId && { categoryId }),
        ...(taxRateId && { taxRateId }),
        ...(sku.trim() && { sku: sku.trim().toUpperCase() }),
        ...(barcode.trim() && { barcode: barcode.trim() }),
        ...(hsnCode.trim() && { hsnSac: hsnCode.trim() }),
        sellingPrice: String(sellingPrice),
        mrp: String(sellingPrice),
        priceIncludesTax,
        tracksStock: itemType === 'SERVICE' ? false : tracksStock,
        sellsByWeight: false,
        isVeg: foodDiet === 'VEG' ? true : (foodDiet === 'NON_VEG' ? false : null),
        requiresPrescription: requiresRx,
        tracksBatches,
        tracksExpiry: tracksBatches || !!expiryDate,
        ...(openingStock && Number(openingStock) > 0 && {
          openingStock: String(openingStock),
          locationId: locationId || undefined,
          batchNo: batchNo.trim() || undefined,
          expiryDate: expiryDate || undefined,
          purchaseRate: costPrice ? String(costPrice) : undefined
        })
      };

      await billingApi.createItem(payload);
      setSavedSuccess(true);
      setTimeout(() => {
        navigate('/inventory/stock');
      }, 1200);
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to save inventory item');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Top Ribbon & Actions */}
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
              Create New Inventory Item
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-xs font-semibold">
              Live Catalogue
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-teal-100 text-teal-800 text-xs font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-teal-600" /> Multi-Vertical SKU
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Configure product catalog metadata, pricing, tax rate, and initialize opening warehouse stock.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/inventory/stock')}
            className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-sm font-semibold transition-colors"
          >
            Discard
          </button>
          <button
            onClick={handleSave}
            disabled={submitting || savedSuccess}
            className="px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {savedSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>Saved & Stock Added!</span>
              </>
            ) : submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Saving Item & Stock...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save & Activate Item</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 font-medium shadow-sm">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
          <div className="flex-1">{errorMessage}</div>
          <button onClick={() => setErrorMessage('')} className="text-xs font-bold text-rose-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Form Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left Form Column (8 of 12) */}
        <div className="xl:col-span-8 space-y-6">
          {/* Section 1: Basic Details */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 text-base">1. Basic Item Details</h2>
                  <p className="text-xs text-slate-500">Classification, item title, unit of measure, and SKU.</p>
                </div>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-500">SEC-01</span>
            </div>

            {/* Item Type Radios */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Item Nature / Type <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { id: 'GOODS', label: 'Goods', desc: 'Standard physical stock', icon: Package },
                  { id: 'RECIPE', label: 'Recipe / BOM', desc: 'F&B prepared dish', icon: Soup },
                  { id: 'SERVICE', label: 'Service / Charge', desc: 'Consultation & labor', icon: Wrench },
                  { id: 'ROOM_CHARGE', label: 'Room Charge', desc: 'Tariff & accommodations', icon: Hotel },
                ].map((type) => {
                  const Icon = type.icon;
                  const isSelected = itemType === type.id;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setItemType(type.id)}
                      className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-teal-600 bg-teal-50/50 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Icon className={`w-5 h-5 ${isSelected ? 'text-teal-700' : 'text-slate-400'}`} />
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-teal-700" />}
                      </div>
                      <div>
                        <div className={`font-semibold text-sm ${isSelected ? 'text-teal-900' : 'text-slate-800'}`}>
                          {type.label}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{type.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Name and Category */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-7 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Item Title / Display Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-teal-600 font-medium"
                  placeholder="e.g. Amul Salted Butter 500g"
                  required
                />
              </div>

              <div className="md:col-span-5 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-teal-600 bg-white"
                >
                  <option value="">-- Select Category --</option>
                  {setupData.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Base Unit, SKU and Barcode */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Base Unit (UOM) <span className="text-rose-500">*</span>
                </label>
                <select
                  value={baseUnitId}
                  onChange={(e) => setBaseUnitId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-teal-600 bg-white font-medium"
                  required
                >
                  {setupData.units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.code} ({unit.name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 uppercase">
                    SKU Code
                  </label>
                  <button
                    type="button"
                    onClick={() => setSku(`SKU-${Math.floor(1000 + Math.random() * 9000)}`)}
                    className="text-[11px] text-teal-700 hover:underline font-semibold"
                  >
                    Auto
                  </button>
                </div>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g. BUT-500"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-teal-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Barcode / EAN-13
                </label>
                <div className="relative">
                  <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-teal-600"
                    placeholder="e.g. 8901262010053"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Pricing & Tax */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 text-base">2. Pricing & Taxation</h2>
                  <p className="text-xs text-slate-500">Retail price, cost estimation, and GST tax slabs.</p>
                </div>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-500">SEC-02</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Purchase / Cost Rate (₹)
                </label>
                <div className="relative">
                  <span className="text-slate-400 absolute left-3 top-2.5 text-sm font-semibold">₹</span>
                  <input
                    type="number"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-10 pl-7 pr-3 rounded-lg border border-slate-200 text-sm font-mono font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Selling Price / MRP (₹) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="text-teal-700 absolute left-3 top-2.5 text-sm font-semibold">₹</span>
                  <input
                    type="number"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-10 pl-7 pr-3 rounded-lg border border-teal-300 text-sm font-mono font-bold text-teal-900 bg-teal-50/20 focus:outline-none focus:ring-1 focus:ring-teal-600"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  GST Tax Slab
                </label>
                <select
                  value={taxRateId}
                  onChange={(e) => handleTaxChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-teal-600 bg-white font-medium"
                >
                  <option value="">0% (Non-GST / Exempt)</option>
                  {setupData.taxRates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.rate}% ({t.name})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  HSN / SAC Code
                </label>
                <input
                  type="text"
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-teal-600"
                  placeholder="e.g. 04022990"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 self-end">
                <div>
                  <div className="text-xs font-semibold text-slate-800">Price Includes Tax</div>
                  <div className="text-[11px] text-slate-500">Tax is already baked into Selling Price</div>
                </div>
                <input
                  type="checkbox"
                  checked={priceIncludesTax}
                  onChange={(e) => setPriceIncludesTax(e.target.checked)}
                  className="w-4 h-4 rounded text-teal-600 accent-teal-600"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Opening Stock & Warehouse Location */}
          <div className="bg-white rounded-xl border border-teal-200 shadow-sm p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-teal-100">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center text-teal-800">
                  <Warehouse className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 text-base">3. Add Stock / Opening Inventory</h2>
                  <p className="text-xs text-slate-500">Initialize on-hand quantity directly into your store location.</p>
                </div>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                Live Stock Sync
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 uppercase">
                  Initial Stock Quantity
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={openingStock}
                    onChange={(e) => setOpeningStock(e.target.value)}
                    placeholder="e.g. 50"
                    className="w-full h-10 px-3.5 rounded-lg border border-teal-300 bg-teal-50/20 text-sm font-mono font-bold text-teal-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-500">
                    {selectedUnit}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Stock ledger entry will be posted upon saving.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Target Stock Location
                </label>
                <select
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-teal-600 bg-white font-medium"
                >
                  {setupData.locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500">
                  Physical warehouse or outlet where this stock is placed.
                </p>
              </div>
            </div>

            {/* Batch & Expiry optional details */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-slate-800">Track Batches / Lots & Expiry</div>
                  <div className="text-[11px] text-slate-500">Useful for food expiry dates and pharmaceutical medicines</div>
                </div>
                <input
                  type="checkbox"
                  checked={tracksBatches}
                  onChange={(e) => setTracksBatches(e.target.checked)}
                  className="w-4 h-4 rounded text-teal-600 accent-teal-600"
                />
              </div>

              {tracksBatches && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Batch / Lot Number</label>
                    <input
                      type="text"
                      value={batchNo}
                      onChange={(e) => setBatchNo(e.target.value)}
                      placeholder="e.g. LOT-2026-01"
                      className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Expiry Date</label>
                    <input
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Rail Preview Column (4 of 12) */}
        <div className="xl:col-span-4 space-y-6 sticky top-20">
          {/* Real-time POS Preview Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-teal-600" /> Live Terminal Preview
              </span>
              <span className="text-[10px] bg-teal-50 text-teal-700 font-semibold px-2 py-0.5 rounded">
                POS Ready
              </span>
            </div>

            {/* Simulated Menu/POS Item Card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 shadow-sm space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                    <span className="font-bold text-slate-900 text-base">{itemName || 'Untitled Product'}</span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono mt-0.5">
                    {sku || 'AUTO-SKU'} • {selectedCategoryName}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-teal-800 font-mono">
                    ₹{Number(sellingPrice || 0).toFixed(2)}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {priceIncludesTax ? 'incl. GST' : '+ GST extra'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs">
                <span className="text-slate-500">Unit: <strong className="text-slate-700">{selectedUnit}</strong></span>
                <span className="text-slate-500">Stock: <strong className="text-emerald-700 font-bold">{openingStock || 0}</strong></span>
                <span className="text-slate-500">GST: <strong className="text-slate-700">{gstPercent}%</strong></span>
              </div>
            </div>

            {/* Profit Margin Breakdown Widget */}
            <div className="bg-teal-900 text-white p-4 rounded-xl space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-teal-200">
                <span>MARGIN METRICS</span>
                <span className="font-mono text-emerald-300 font-bold">{grossMarginPercent.toFixed(1)}% MARGIN</span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-teal-100">
                  <span>Gross Selling Rate:</span>
                  <span className="font-mono">₹{Number(sellingPrice || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-teal-200">
                  <span>Estimated GST ({gstPercent}%):</span>
                  <span className="font-mono">- ₹{taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-teal-100">
                  <span>Net Revenue Realized:</span>
                  <span className="font-mono font-semibold">₹{netRevenue.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-teal-200">
                  <span>Base Purchase Cost:</span>
                  <span className="font-mono">- ₹{Number(costPrice || 0).toFixed(2)}</span>
                </div>
                <div className="pt-2 border-t border-teal-800 flex justify-between font-bold text-emerald-300 text-sm">
                  <span>Gross Profit per {selectedUnit}:</span>
                  <span className="font-mono">₹{grossProfit.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Barcode Simulator */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center">
              <div className="font-mono text-xs tracking-widest text-slate-700 font-semibold mb-1">
                || | |||| | ||| |||| | ||
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                {barcode || sku || 'AUTO-BARCODE'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
