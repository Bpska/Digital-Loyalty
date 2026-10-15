import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Boxes,
  Warehouse,
  UtensilsCrossed,
  Pill,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Download,
  AlertTriangle,
  PlusCircle,
  ExternalLink,
  ShieldAlert,
  Clock,
  Layers,
  ChevronRight,
  TrendingUp,
  FileSpreadsheet,
  X,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { inventoryApi } from '@/lib/api';

export default function StockOverviewPage() {
  const navigate = useNavigate();
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [locations, setLocations] = useState([
    { id: 'all', name: 'All Locations' }
  ]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('VAL_DESC');
  const [showZeroStock, setShowZeroStock] = useState(true);
  const [selectedItemForBatches, setSelectedItemForBatches] = useState(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStock() {
      setLoading(true);
      try {
        const [res, setupRes] = await Promise.all([
          inventoryApi.getItems(),
          inventoryApi.getSetup()
        ]);
        
        if (setupRes?.locations && Array.isArray(setupRes.locations)) {
          setLocations([
            { id: 'all', name: 'All Locations' },
            ...setupRes.locations.map(loc => ({ id: loc.id, name: loc.name, count: 0 }))
          ]);
        }

        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list) {
          const formatted = list.map((item) => {
            const onHand = item.stockBalances?.reduce((sum, b) => sum + Number(b.quantity || 0), 0) || Number(item.onHand || 0);
            const cost = Number(item.costPrice || item.mrp || 0);
            const reorderLevel = Number(item.reorderLevel || 10);
            let status = 'IN_STOCK';
            if (onHand <= 0) {
              status = 'OUT_OF_STOCK';
            } else if (onHand <= reorderLevel) {
              status = 'LOW_STOCK';
            }

            return {
              id: item.id,
              name: item.name,
              sku: item.sku || item.shortName || (item.id ? item.id.slice(0, 8) : 'SKU-001'),
              category: item.category?.name || item.category || item.kind || 'General',
              locationId: item.stockBalances?.[0]?.locationId || 'all',
              location: item.stockBalances?.[0]?.location?.name || 'Main Warehouse',
              onHand,
              reserved: Number(item.reserved || 0),
              available: Math.max(0, onHand - Number(item.reserved || 0)),
              uom: item.baseUnit?.symbol || item.unit || 'Units',
              reorderLevel,
              avgUnitCost: cost,
              costPrice: cost,
              totalValuation: onHand * cost,
              status,
              lastMovement: item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : 'Recent',
              batchTracking: Boolean(item.isBatchTracked || item.batchTracking || (item.batches && item.batches.length > 0)),
              batches: Array.isArray(item.batches) ? item.batches : []
            };
          });
          setItems(formatted);
        }
      } catch (err) {
        console.warn('Failed to load stock overview:', err);
      } finally {
        setLoading(false);
      }
    }
    loadStock();
  }, []);

  // Filter & sort logic
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedLocation !== 'all' && item.locationId !== selectedLocation) {
        return false;
      }
      if (!showZeroStock && item.onHand <= 0) {
        return false;
      }
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'ALL' && !String(item.category || '').toLowerCase().includes(categoryFilter.toLowerCase())) {
        return false;
      }
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchName = String(item.name || '').toLowerCase().includes(query);
        const matchSku = String(item.sku || '').toLowerCase().includes(query);
        const matchCat = String(item.category || '').toLowerCase().includes(query);
        if (!matchName && !matchSku && !matchCat) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'VAL_DESC') return (b.totalValuation || 0) - (a.totalValuation || 0);
      if (sortBy === 'VAL_ASC') return (a.totalValuation || 0) - (b.totalValuation || 0);
      if (sortBy === 'ON_HAND_ASC') return (a.onHand || 0) - (b.onHand || 0);
      if (sortBy === 'NAME_ASC') return String(a.name || '').localeCompare(String(b.name || ''));
      return 0;
    });
  }, [items, selectedLocation, search, statusFilter, categoryFilter, sortBy, showZeroStock]);

  const totalStockValue = useMemo(() => {
    return items.reduce((sum, i) => sum + (Number(i.totalValuation) || 0), 0);
  }, [items]);

  const lowStockCount = useMemo(() => {
    return items.filter(i => i.status === 'LOW_STOCK').length;
  }, [items]);

  const outOfStockCount = useMemo(() => {
    return items.filter(i => i.status === 'OUT_OF_STOCK').length;
  }, [items]);

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-800 mb-1">
            <span>Multi-Vertical Enterprise Ledger</span>
            <span className="w-1.5 h-1.5 rounded-full bg-teal-600"></span>
            <span className="text-teal-700">Active Warehouse Engine</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            Stock Levels & Valuations
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time on-hand quantities, multi-outlet valuation balances, and reorder prompts.
          </p>
        </div>

        {/* Quick Action Toolstrip */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate('/inventory/expiry')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-sm font-medium hover:bg-rose-100 transition-colors shadow-sm"
          >
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>Expiry Alerts (11)</span>
            <span className="text-[10px] bg-rose-200/60 text-rose-800 px-1.5 py-0.5 rounded font-mono">FEFO</span>
          </button>

          <button
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export Ledger</span>
          </button>

          <button
            onClick={() => navigate('/inventory/purchases')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Boxes className="w-4 h-4 text-teal-600" />
            <span>Purchase Orders</span>
          </button>

          <button
            onClick={() => navigate('/inventory/stock/adjust')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Adjust Stock</span>
          </button>
        </div>
      </div>

      {/* Location Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200/80">
        {locations.map((loc) => {
          const isActive = selectedLocation === loc.id;
          return (
            <button
              key={loc.id}
              onClick={() => setSelectedLocation(loc.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-100'
              }`}
            >
              {loc.id === 'central' && <Warehouse className="w-4 h-4" />}
              {loc.id === 'kitchen' && <UtensilsCrossed className="w-4 h-4" />}
              {loc.id === 'pharmacy' && <Pill className="w-4 h-4" />}
              {loc.id === 'all' && <Boxes className="w-4 h-4" />}
              <span>{loc.name}</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {loc.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Valuation */}
        <div className="relative overflow-hidden rounded-xl bg-white p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Total Stock Valuation
              </span>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                ₹{totalStockValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700 border border-teal-100">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="text-teal-700 font-semibold flex items-center gap-1">
              +4.2% vs last week
            </span>
            <span className="font-mono text-slate-600">842 Total SKUs</span>
          </div>
        </div>

        {/* Card 2: Low Stock */}
        <div className="relative overflow-hidden rounded-xl bg-white p-5 border border-amber-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
                Low Stock Warning
              </span>
              <div className="text-2xl font-bold text-amber-900 mt-1">
                {lowStockCount} <span className="text-sm font-normal text-slate-500">items</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center text-amber-700 border border-amber-100">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-medium">
              Reorder Threshold Reached
            </span>
            <button
              onClick={() => navigate('/inventory/purchases')}
              className="text-teal-700 hover:underline font-semibold"
            >
              Order Now
            </button>
          </div>
        </div>

        {/* Card 3: Out of Stock */}
        <div className="relative overflow-hidden rounded-xl bg-white p-5 border border-rose-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-rose-700 uppercase tracking-wider">
                Out of Stock (Zero Balance)
              </span>
              <div className="text-2xl font-bold text-rose-900 mt-1">
                {outOfStockCount} <span className="text-sm font-normal text-slate-500">critical SKUs</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-rose-50 flex items-center justify-center text-rose-700 border border-rose-100">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-rose-700 font-semibold">Immediate Stockout Risk</span>
            <button
              onClick={() => setStatusFilter('OUT_OF_STOCK')}
              className="text-teal-700 hover:underline font-semibold"
            >
              Filter Out of Stock
            </button>
          </div>
        </div>

        {/* Card 4: Expiring in 30 Days */}
        <div className="relative overflow-hidden rounded-xl bg-white p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Expiring in 30 Days
              </span>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                11 <span className="text-sm font-normal text-slate-500">batches</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-700 border border-indigo-100">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Pharma & Dairy FEFO</span>
            <button
              onClick={() => navigate('/inventory/expiry')}
              className="text-rose-600 hover:underline font-semibold"
            >
              View Expiry Schedule
            </button>
          </div>
        </div>
      </div>

      {/* Filters and Controls Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, SKU, category..."
            className="w-full h-9 pl-9 pr-4 rounded-lg bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-teal-600 focus:bg-white"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-9 text-xs">
            <span className="text-slate-400 font-semibold uppercase">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Stock</option>
              <option value="HEALTHY">Normal (&gt; Safe Level)</option>
              <option value="LOW_STOCK">Low Stock Alert</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
            </select>
          </div>

          {/* Category */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-9 text-xs">
            <span className="text-slate-400 font-semibold uppercase">Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Categories</option>
              <option value="Spices">Spices & Dairy</option>
              <option value="Antibiotics">Antibiotics & Clinical</option>
              <option value="Beverages">Beverages & Spirits</option>
              <option value="Linens">Linens & Amenities</option>
            </select>
          </div>

          {/* Sort */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-9 text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 mr-1" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="VAL_DESC">Valuation: High to Low</option>
              <option value="VAL_ASC">Valuation: Low to High</option>
              <option value="ON_HAND_ASC">Stock Level: Lowest First</option>
              <option value="NAME_ASC">Item Name: A-Z</option>
            </select>
          </div>

          {/* Zero Stock Toggle */}
          <label className="flex items-center gap-1.5 px-3 h-9 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors text-xs text-slate-700 select-none">
            <input
              type="checkbox"
              checked={showZeroStock}
              onChange={(e) => setShowZeroStock(e.target.checked)}
              className="rounded text-teal-600 focus:ring-0 accent-teal-600"
            />
            <span>Show Zero Stock</span>
          </label>
        </div>
      </div>

      {/* Main Stock Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Item & SKU</th>
                <th className="px-4 py-3">Storage Location</th>
                <th className="px-4 py-3 text-right">On Hand</th>
                <th className="px-4 py-3 text-right">Reserved</th>
                <th className="px-4 py-3 text-right">Available</th>
                <th className="px-4 py-3 text-right">Avg Unit Cost</th>
                <th className="px-4 py-3 text-right">Total Valuation</th>
                <th className="px-4 py-3">Last Movement</th>
                <th className="px-5 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    <Loader2 className="w-8 h-8 mx-auto mb-2 text-teal-600 animate-spin" />
                    <p className="text-sm font-medium text-slate-600">Loading live stock levels...</p>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    <Boxes className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                    <p className="text-base font-medium text-slate-600">No inventory items matched your filter.</p>
                    <p className="text-xs text-slate-400 mt-1">Try clearing your search query or selecting All Locations.</p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isLow = item.status === 'LOW_STOCK';
                  const isOut = item.status === 'OUT_OF_STOCK';

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-teal-50/30 transition-colors group"
                    >
                      {/* Name & SKU */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              isOut
                                ? 'bg-rose-500 ring-2 ring-rose-200'
                                : isLow
                                ? 'bg-amber-500 ring-2 ring-amber-200'
                                : 'bg-teal-600'
                            }`}
                          />
                          <div>
                            <div className="font-semibold text-slate-900 group-hover:text-teal-900">
                              {item.name}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="font-mono text-xs text-slate-400 uppercase font-semibold">
                                {item.sku}
                              </span>
                              <span className="text-[11px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                                {item.category}
                              </span>
                              {item.batchTracking && (
                                <span className="text-[10px] text-teal-800 bg-teal-50 border border-teal-200 px-1 rounded font-medium">
                                  Batched
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Location */}
                      <td className="px-4 py-3.5">
                        <span className="text-xs font-medium text-slate-600">
                          {item.location}
                        </span>
                      </td>

                      {/* On Hand */}
                      <td className="px-4 py-3.5 text-right font-medium">
                        <span
                          className={`font-semibold ${
                            isOut
                              ? 'text-rose-600'
                              : isLow
                              ? 'text-amber-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {item.onHand} {item.uom}
                        </span>
                      </td>

                      {/* Reserved */}
                      <td className="px-4 py-3.5 text-right text-xs text-slate-400">
                        {item.reserved} {item.uom}
                      </td>

                      {/* Available */}
                      <td className="px-4 py-3.5 text-right font-semibold text-teal-800">
                        {item.available} {item.uom}
                      </td>

                      {/* Unit Cost */}
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600">
                        ₹{item.avgUnitCost.toFixed(2)}
                      </td>

                      {/* Total Valuation */}
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900">
                        ₹{item.totalValuation.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>

                      {/* Last Movement */}
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {item.lastMovement}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {item.batchTracking && (
                            <button
                              onClick={() => setSelectedItemForBatches(item)}
                              title="View Batches"
                              className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition-colors"
                            >
                              Batches
                            </button>
                          )}
                          <button
                            onClick={() => navigate('/inventory/stock/adjust')}
                            title="Adjust Stock"
                            className="px-2 py-1 rounded bg-teal-50 hover:bg-teal-100 text-xs font-semibold text-teal-700 transition-colors"
                          >
                            Adjust
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Batches Modal */}
      {selectedItemForBatches && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
            <div className="p-4 bg-teal-800 text-white flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-base">Active Batches & Expiry Dates</h3>
                <p className="text-xs text-teal-200 font-mono mt-0.5">{selectedItemForBatches.name} ({selectedItemForBatches.sku})</p>
              </div>
              <button
                onClick={() => setSelectedItemForBatches(null)}
                className="p-1 rounded-lg hover:bg-teal-700 text-teal-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="text-xs text-slate-500">
                Tracking according to First-Expired, First-Out (FEFO) dispensing policy:
              </div>

              {selectedItemForBatches.batches.length === 0 ? (
                <div className="p-4 bg-slate-50 rounded-lg text-center text-xs text-slate-500">
                  No explicit batches assigned for this item.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg overflow-hidden">
                  {selectedItemForBatches.batches.map((batch, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between bg-white text-xs">
                      <div>
                        <div className="font-mono font-bold text-slate-800">
                          Batch #{batch.batchNo}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          Exp: <span className="font-semibold text-slate-700">{batch.expDate}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-slate-900">
                          {batch.qty} {selectedItemForBatches.uom}
                        </div>
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold mt-0.5 ${
                            batch.status === 'CRITICAL_30D'
                              ? 'bg-rose-100 text-rose-800'
                              : batch.status === 'NEAR_EXPIRY'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {batch.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  onClick={() => setSelectedItemForBatches(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    setSelectedItemForBatches(null);
                    navigate('/inventory/expiry');
                  }}
                  className="px-4 py-2 rounded-lg bg-teal-700 text-white hover:bg-teal-800 text-xs font-semibold"
                >
                  Manage Expiry
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Ledger Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-teal-50 flex items-center justify-center text-teal-700">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Export Stock Valuation Ledger</h3>
                <p className="text-xs text-slate-500">Includes all {filteredItems.length} filtered items</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Export format complies with GST Audit Schedule (Form GSTR-9C) and includes HSN classifications, current valuation, and multi-location balances.
            </p>
            <div className="space-y-2 text-xs">
              <label className="flex items-center gap-2">
                <input type="radio" name="exportFmt" defaultChecked className="accent-teal-700" />
                <span>Excel Spreadsheet (.xlsx)</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="exportFmt" className="accent-teal-700" />
                <span>CSV File (.csv)</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="exportFmt" className="accent-teal-700" />
                <span>PDF Summary Valuation Statement</span>
              </label>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
              >
                Download Ledger
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
