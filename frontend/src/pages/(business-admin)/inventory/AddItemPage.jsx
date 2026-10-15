import React, { useState, useMemo } from 'react';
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
  Info
} from 'lucide-react';

export default function AddItemPage() {
  const navigate = useNavigate();

  // Form State
  const [itemType, setItemType] = useState('goods'); // goods | recipe | service | room_charge
  const [itemName, setItemName] = useState('Paneer Butter Masala (Special)');
  const [category, setCategory] = useState('Main Course (Gravy & Curries)');
  const [sku, setSku] = useState('REST-PBM-02');
  const [barcode, setBarcode] = useState('8901234567890');
  
  // Terminals / Verticals visibility
  const [verticals, setVerticals] = useState({
    restaurant: true,
    pharmacy: false,
    hotel: true,
    clinic: false,
    counter: true
  });

  // Pricing & Tax
  const [costPrice, setCostPrice] = useState(140);
  const [sellingPrice, setSellingPrice] = useState(280);
  const [gstPercent, setGstPercent] = useState(5);
  const [hsnCode, setHsnCode] = useState('21069099');
  const [priceIncludesTax, setPriceIncludesTax] = useState(true);

  // Inventory & UOM
  const [uom, setUom] = useState('portions');
  const [reorderLevel, setReorderLevel] = useState(15);
  const [safetyStock, setSafetyStock] = useState(60);
  const [leadTimeDays, setLeadTimeDays] = useState(2);
  const [storageLocation, setStorageLocation] = useState('Kitchen & Cold Storage');
  const [tracksBatches, setTracksBatches] = useState(true);

  // Vertical specific
  const [foodDiet, setFoodDiet] = useState('VEG'); // VEG | NON_VEG | VEGAN
  const [kotStation, setKotStation] = useState('Main Kitchen (Curry Station)');
  const [pharmaSchedule, setPharmaSchedule] = useState('NONE');
  const [requiresRx, setRequiresRx] = useState(false);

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

  const toggleVertical = (key) => {
    setVerticals(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => {
      navigate('/inventory/stock');
    }, 1200);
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
              Draft
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-teal-100 text-teal-800 text-xs font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-teal-600" /> Multi-Vertical SKU
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Configure product metadata, tax schedules, inventory units, and vertical-specific point-of-sale visibility.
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
            disabled={savedSuccess}
            className="px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {savedSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>Saved Successfully!</span>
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
                  <p className="text-xs text-slate-500">Core identification, vertical routing, and catalog classification.</p>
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
                  { id: 'goods', label: 'Goods', desc: 'Raw or resale inventory', icon: Package },
                  { id: 'recipe', label: 'Recipe / BOM', desc: 'Kitchen prep & assembly', icon: Soup },
                  { id: 'service', label: 'Service / Charge', desc: 'Labor, dry clean, fee', icon: Wrench },
                  { id: 'room_charge', label: 'Room Charge', desc: 'Tariff & extra bed', icon: Hotel },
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
                  placeholder="e.g. Paneer Butter Masala / Augmentin 625 Duo"
                />
              </div>

              <div className="md:col-span-5 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-teal-600 bg-white"
                >
                  <option>Main Course (Gravy & Curries)</option>
                  <option>Hot Beverages & Chai</option>
                  <option>Antibiotics & Clinical</option>
                  <option>Analgesics & IV Fluids</option>
                  <option>Linens & Guest Amenities</option>
                  <option>Spices & Dairy</option>
                </select>
              </div>
            </div>

            {/* SKU and Barcode */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 uppercase">
                    SKU Code <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setSku(`SKU-${Math.floor(1000 + Math.random() * 9000)}`)}
                    className="text-[11px] text-teal-700 hover:underline font-semibold"
                  >
                    Auto-Generate
                  </button>
                </div>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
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
                    placeholder="Scan or enter 13-digit barcode"
                  />
                </div>
              </div>
            </div>

            {/* Vertical / Terminal Visibility Checkboxes */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <label className="text-xs font-semibold text-slate-700 uppercase">
                Active in Verticals & POS Terminals
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {[
                  { key: 'restaurant', label: 'Dine-In Restaurant', icon: UtensilsCrossed },
                  { key: 'pharmacy', label: 'Pharmacy POS', icon: Pill },
                  { key: 'hotel', label: 'Hotel Front Desk', icon: Hotel },
                  { key: 'clinic', label: 'Clinic Billing', icon: Info },
                  { key: 'counter', label: 'Fast Counter POS', icon: Package }
                ].map((term) => {
                  const Icon = term.icon;
                  const isChecked = verticals[term.key];
                  return (
                    <button
                      key={term.key}
                      type="button"
                      onClick={() => toggleVertical(term.key)}
                      className={`p-2.5 rounded-lg border text-left text-xs transition-colors flex items-center gap-2 ${
                        isChecked
                          ? 'border-teal-600 bg-teal-50 text-teal-900 font-semibold'
                          : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="rounded text-teal-600 accent-teal-600"
                      />
                      <span>{term.label}</span>
                    </button>
                  );
                })}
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
                  <p className="text-xs text-slate-500">Procurement costs, customer rates, GST rates, and margin simulation.</p>
                </div>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-500">SEC-02</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Cost / Purchase Rate (₹)
                </label>
                <div className="relative">
                  <span className="text-slate-400 absolute left-3 top-2.5 text-sm font-semibold">₹</span>
                  <input
                    type="number"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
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
                    className="w-full h-10 pl-7 pr-3 rounded-lg border border-teal-300 text-sm font-mono font-bold text-teal-900 bg-teal-50/20 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  GST Tax Slab
                </label>
                <select
                  value={gstPercent}
                  onChange={(e) => setGstPercent(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-teal-600 bg-white font-medium"
                >
                  <option value={0}>0% (Exempt)</option>
                  <option value={5}>5% (F&B / Essential Grains)</option>
                  <option value={12}>12% (Pharma / Processed Food)</option>
                  <option value={18}>18% (Beverages / Standard Services)</option>
                  <option value={28}>28% (Luxury / Aerated Drinks)</option>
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
                  placeholder="e.g. 21069099 or 30042010"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 self-end">
                <div>
                  <div className="text-xs font-semibold text-slate-800">Price Includes GST</div>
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

          {/* Section 3: Inventory & Units */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 text-base">3. Units & Stock Reorder Rules</h2>
                  <p className="text-xs text-slate-500">Threshold alerts, safety stock, lead times, and batch tracking.</p>
                </div>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-500">SEC-03</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Primary Unit (UOM)
                </label>
                <select
                  value={uom}
                  onChange={(e) => setUom(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm bg-white"
                >
                  <option value="portions">portions</option>
                  <option value="kg">kg (Kilograms)</option>
                  <option value="strips">strips (Tablets)</option>
                  <option value="vials">vials (Liquids)</option>
                  <option value="pcs">pcs (Pieces)</option>
                  <option value="cans">cans</option>
                  <option value="bottles">bottles</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Min Reorder Level
                </label>
                <input
                  type="number"
                  value={reorderLevel}
                  onChange={(e) => setReorderLevel(Number(e.target.value))}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Safety Stock Max
                </label>
                <input
                  type="number"
                  value={safetyStock}
                  onChange={(e) => setSafetyStock(Number(e.target.value))}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Lead Time (Days)
                </label>
                <input
                  type="number"
                  value={leadTimeDays}
                  onChange={(e) => setLeadTimeDays(Number(e.target.value))}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Primary Storage Location
                </label>
                <select
                  value={storageLocation}
                  onChange={(e) => setStorageLocation(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm bg-white"
                >
                  <option>Kitchen & Cold Storage</option>
                  <option>Main Store / Central Warehouse</option>
                  <option>Pharmacy Shelf & Dispensary</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 self-end">
                <div>
                  <div className="text-xs font-semibold text-slate-800">Track Batches & Expiry (FEFO)</div>
                  <div className="text-[11px] text-slate-500">Requires batch number and expiration date on inward GRN</div>
                </div>
                <input
                  type="checkbox"
                  checked={tracksBatches}
                  onChange={(e) => setTracksBatches(e.target.checked)}
                  className="w-4 h-4 rounded text-teal-600 accent-teal-600"
                />
              </div>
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
                    <span className="font-bold text-slate-900 text-base">{itemName || 'Untitled Item'}</span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono mt-0.5">{sku} • {category}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-teal-800 font-mono">
                    ₹{Number(sellingPrice).toFixed(2)}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {priceIncludesTax ? 'incl. GST' : '+ GST extra'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs">
                <span className="text-slate-500">Unit: <strong className="text-slate-700">{uom}</strong></span>
                <span className="text-slate-500">HSN: <strong className="text-slate-700 font-mono">{hsnCode}</strong></span>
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
                  <span className="font-mono">₹{Number(sellingPrice).toFixed(2)}</span>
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
                  <span>Base Procurement Cost:</span>
                  <span className="font-mono">- ₹{Number(costPrice).toFixed(2)}</span>
                </div>
                <div className="pt-2 border-t border-teal-800 flex justify-between font-bold text-emerald-300 text-sm">
                  <span>Gross Profit per {uom}:</span>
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
                {barcode || 'NO BARCODE ASSIGNED'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
