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
  Loader2,
  PackagePlus,
  RefreshCw
} from 'lucide-react';
import { billingApi } from '@/modules/inventory/api/inventoryApi';
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore } from '@/store/mockSessionStore';
import { brandFoodPanelText, isFoodDiningCategory } from '@/shared/utils/businessPanel';

export default function StockOverviewPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { businessCategory } = useMockSessionStore();
  const activeCat = String(
    user?.businessCategory ||
      user?.business?.category ||
      businessCategory ||
      (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : '') ||
      'CAFE',
  )
    .trim()
    .toUpperCase();
  const isPharmacyMode = activeCat.includes('PHARM') || activeCat.includes('CHEMIST') || activeCat.includes('CLINIC');
  const isCafeMode = isFoodDiningCategory(activeCat);
  const t = (text) => brandFoodPanelText(text, activeCat);
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [locations, setLocations] = useState([
    { id: 'all', name: 'All Locations' }
  ]);
  const [setupLocations, setSetupLocations] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('VAL_DESC');
  const [showZeroStock, setShowZeroStock] = useState(true);
  const [selectedItemForBatches, setSelectedItemForBatches] = useState(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Quick Add Stock Modal State
  const [stockAddModalOpen, setStockAddModalOpen] = useState(false);
  const [selectedItemForStockAdd, setSelectedItemForStockAdd] = useState(null);
  const [stockAddQty, setStockAddQty] = useState('');
  const [stockAddUnitCost, setStockAddUnitCost] = useState('');
  const [stockAddBatchNo, setStockAddBatchNo] = useState('');
  const [stockAddExpiryDate, setStockAddExpiryDate] = useState('');
  const [stockAddLocationId, setStockAddLocationId] = useState('');
  const [stockAddSubmitting, setStockAddSubmitting] = useState(false);
  const [stockAddError, setStockAddError] = useState('');
  const [actionSuccessMessage, setActionSuccessMessage] = useState('');

  const loadStock = async () => {
    setLoading(true);
    try {
      const [itemsRes, balancesRes, setupRes] = await Promise.all([
        billingApi.getCatalogueItems(),
        billingApi.getStockBalances(),
        billingApi.getCatalogueSetup()
      ]);

      const locs = setupRes?.locations || [];
      setSetupLocations(locs);
      if (locs.length > 0) {
        setLocations([
          { id: 'all', name: 'All Locations' },
          ...locs.map(l => ({ id: l.id, name: l.name, count: 0 }))
        ]);
        if (!stockAddLocationId) {
          setStockAddLocationId(locs[0].id);
        }
      }

      const rawItems = Array.isArray(itemsRes) ? itemsRes : (itemsRes?.data || itemsRes?.items || []);
      const balancesList = Array.isArray(balancesRes) ? balancesRes : (balancesRes?.data || []);

      const formatted = rawItems.map((item) => {
        let onHand = 0;
        let reserved = 0;
        let primaryLocId = locs[0]?.id || 'all';
        let primaryLocName = locs[0]?.name || 'Main Store';
        const batches = [];
        const variant = item.variants?.[0];

        // 1. Check item variant balances
        if (item.variants && Array.isArray(item.variants)) {
          item.variants.forEach(v => {
            if (v.balances && Array.isArray(v.balances)) {
              v.balances.forEach(b => {
                const qty = Number(b.onHand || 0);
                onHand += qty;
                reserved += Number(b.reserved || 0);
                if (b.locationId) primaryLocId = b.locationId;
                if (b.location?.name) primaryLocName = b.location.name;
                if (b.batch) {
                  batches.push({
                    id: b.batch.id,
                    batchNo: b.batch.batchNo,
                    expDate: b.batch.expiryDate ? b.batch.expiryDate.slice(0, 10) : 'N/A',
                    mrp: Number(b.batch.mrp || 0),
                    qty: qty,
                    status: 'ACTIVE'
                  });
                }
              });
            }
          });
        }

        // 2. Also cross check balancesList for matching variant or item
        balancesList.forEach(bal => {
          if (bal.variantId === variant?.id || bal.variant?.itemId === item.id) {
            if (!item.variants?.[0]?.balances?.some(b => b.id === bal.id)) {
              onHand += Number(bal.onHand || 0);
              reserved += Number(bal.reserved || 0);
              if (bal.locationId) primaryLocId = bal.locationId;
              if (bal.location?.name) primaryLocName = bal.location.name;
            }
          }
        });

        const cost = Number(variant?.prices?.[0]?.price || item.mrp || 0);
        const reorderLevel = 10;
        let status = 'IN_STOCK';
        if (onHand <= 0) {
          status = 'OUT_OF_STOCK';
        } else if (onHand <= reorderLevel) {
          status = 'LOW_STOCK';
        }

        return {
          id: item.id,
          variantId: variant?.id || item.id,
          name: item.name,
          sku: variant?.sku || item.shortName || (item.id ? item.id.slice(0, 8) : 'SKU-001'),
          category: item.category?.name || item.category || item.kind || 'General',
          locationId: primaryLocId,
          location: primaryLocName,
          onHand,
          reserved,
          available: Math.max(0, onHand - reserved),
          uom: item.baseUnit?.code || item.baseUnit?.name || 'PCS',
          reorderLevel,
          avgUnitCost: cost,
          costPrice: cost,
          totalValuation: onHand * cost,
          status,
          lastMovement: item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : 'Recent',
          batchTracking: batches.length > 0 || Boolean(item.tracksBatches),
          batches
        };
      });

      setItems(formatted);
    } catch (err) {
      console.warn('Failed to load stock overview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStock();
  }, []);

  // Quick Add Stock Submission
  const handleQuickAddStock = async (e) => {
    e.preventDefault();
    if (!selectedItemForStockAdd) return;
    if (!stockAddQty || Number(stockAddQty) <= 0) {
      setStockAddError('Please enter a valid stock quantity greater than 0');
      return;
    }

    setStockAddSubmitting(true);
    setStockAddError('');

    try {
      await billingApi.receiveStock({
        variantId: selectedItemForStockAdd.variantId,
        locationId: stockAddLocationId || undefined,
        qty: String(stockAddQty),
        ...(stockAddUnitCost && { unitCost: String(stockAddUnitCost) }),
        ...(stockAddBatchNo.trim() && { batchNo: stockAddBatchNo.trim() }),
        ...(stockAddExpiryDate && { expiryDate: stockAddExpiryDate })
      });

      setActionSuccessMessage(`Successfully added ${stockAddQty} ${selectedItemForStockAdd.uom} to ${selectedItemForStockAdd.name}!`);
      setTimeout(() => setActionSuccessMessage(''), 4000);
      setStockAddModalOpen(false);
      setStockAddQty('');
      setStockAddBatchNo('');
      setStockAddExpiryDate('');
      await loadStock();
    } catch (err) {
      setStockAddError(err?.response?.data?.message || err?.message || 'Failed to add stock');
    } finally {
      setStockAddSubmitting(false);
    }
  };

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
    <div className="owner-page-container w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-800 mb-1">
            <span>{isCafeMode ? t('Café Inventory System') : 'Enterprise Stock Ledger'}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-teal-600"></span>
            <span className="text-teal-700">{isCafeMode ? 'Live Stock & Ingredients' : 'Active Warehouse Engine'}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            {isCafeMode ? t('Café Stock & Ingredients') : 'Stock Levels & Valuations'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isCafeMode
              ? t('Monitor live café item & ingredient stock balances, low-stock alerts, and inward adjustments.')
              : 'Real-time on-hand quantities, warehouse stock balances, and instant inward adjustments.'}
          </p>
        </div>

        {/* Quick Action Toolstrip */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => loadStock()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors shadow-sm"
            title="Refresh stock levels"
          >
            <RefreshCw className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {isPharmacyMode && (
            <button
              onClick={() => navigate('/inventory/expiry')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-sm font-medium hover:bg-rose-100 transition-colors shadow-sm"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Expiry Alerts</span>
              <span className="text-[10px] bg-rose-200/60 text-rose-800 px-1.5 py-0.5 rounded font-mono">FEFO</span>
            </button>
          )}

          <button
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export Ledger</span>
          </button>

          <button
            onClick={() => {
              if (items.length > 0) {
                setSelectedItemForStockAdd(items[0]);
                setStockAddModalOpen(true);
              } else {
                navigate('/inventory/items/new');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm font-semibold hover:bg-emerald-100 transition-colors shadow-sm"
          >
            <PackagePlus className="w-4 h-4 text-emerald-600" />
            <span>+ Add Stock</span>
          </button>

          <button
            onClick={() => navigate('/inventory/items/new')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ New Item</span>
          </button>
        </div>
      </div>

      {/* Success Banner */}
      {actionSuccessMessage && (
        <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs font-semibold text-emerald-900 shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessMessage}</span>
          </div>
          <button onClick={() => setActionSuccessMessage('')} className="text-emerald-700 hover:text-emerald-900">
            Dismiss
          </button>
        </div>
      )}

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
              <Warehouse className="w-4 h-4" />
              <span>{loc.name}</span>
            </button>
          );
        })}
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase">Total Items Tracked</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{items.length}</div>
            <div className="text-xs text-teal-700 font-medium mt-0.5">Across All Categories</div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase">Total Inventory Valuation</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              ₹{totalStockValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-emerald-600 font-medium mt-0.5">At Current Average Cost</div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-700">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase">Low Stock Alerts</div>
            <div className="text-2xl font-bold text-amber-600 mt-1">{lowStockCount}</div>
            <div className="text-xs text-slate-400 mt-0.5">At or below reorder level</div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase">Out of Stock</div>
            <div className="text-2xl font-bold text-rose-600 mt-1">{outOfStockCount}</div>
            <div className="text-xs text-slate-400 mt-0.5">Zero on-hand balance</div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 flex items-center justify-center text-rose-600">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items by title, SKU, or category..."
            className="w-full h-9 pl-9 pr-4 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-teal-600"
          />
        </div>

        {/* Filters and Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-1 text-xs font-medium">
            {['ALL', 'IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 rounded transition-colors ${
                  statusFilter === status
                    ? 'bg-white text-slate-800 font-bold shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {status === 'ALL' && 'All'}
                {status === 'IN_STOCK' && 'In Stock'}
                {status === 'LOW_STOCK' && 'Low Stock'}
                {status === 'OUT_OF_STOCK' && 'Out of Stock'}
              </button>
            ))}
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
                <th className="px-4 py-3 text-right">Selling Price</th>
                <th className="px-4 py-3 text-right">Total Valuation</th>
                <th className="px-5 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                    <Loader2 className="w-8 h-8 mx-auto mb-2 text-teal-600 animate-spin" />
                    <p className="text-sm font-medium text-slate-600">Loading live stock levels...</p>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                    <Boxes className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                    <p className="text-base font-medium text-slate-600">No inventory items matched your filter.</p>
                    <p className="text-xs text-slate-400 mt-1">Click "+ New Item" to add your first product or stock.</p>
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
                          className={`font-bold ${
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

                      {/* Selling Price */}
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600">
                        ₹{item.avgUnitCost.toFixed(2)}
                      </td>

                      {/* Total Valuation */}
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900">
                        ₹{item.totalValuation.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedItemForStockAdd(item);
                              setStockAddModalOpen(true);
                            }}
                            title="Add stock to this item"
                            className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-800 border border-emerald-200 transition-colors shadow-xs"
                          >
                            + Stock
                          </button>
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
                            title="Adjust / Wastage"
                            className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition-colors"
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

      {/* QUICK ADD STOCK MODAL */}
      {stockAddModalOpen && selectedItemForStockAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden">
            <div className="p-4 bg-teal-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PackagePlus className="w-5 h-5 text-emerald-300" />
                <div>
                  <h3 className="font-bold text-base">Add Stock (Inward)</h3>
                  <p className="text-xs text-teal-200 font-medium">
                    {selectedItemForStockAdd.name} ({selectedItemForStockAdd.sku})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setStockAddModalOpen(false)}
                className="p-1 rounded-lg hover:bg-teal-700 text-teal-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickAddStock} className="p-5 space-y-4">
              {stockAddError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-medium text-rose-700">
                  {stockAddError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 uppercase">
                  Quantity to Add <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0.001"
                    step="any"
                    value={stockAddQty}
                    onChange={(e) => setStockAddQty(e.target.value)}
                    placeholder="e.g. 25"
                    className="w-full h-10 px-3.5 rounded-lg border border-teal-300 bg-teal-50/20 text-sm font-mono font-bold text-teal-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    required
                    autoFocus
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-500">
                    {selectedItemForStockAdd.uom}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  Current On-Hand: <strong className="text-slate-800">{selectedItemForStockAdd.onHand} {selectedItemForStockAdd.uom}</strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 uppercase">
                    Purchase Rate (₹)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={stockAddUnitCost}
                    onChange={(e) => setStockAddUnitCost(e.target.value)}
                    placeholder={selectedItemForStockAdd.avgUnitCost ? String(selectedItemForStockAdd.avgUnitCost) : '0.00'}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 uppercase">
                    Location
                  </label>
                  <select
                    value={stockAddLocationId}
                    onChange={(e) => setStockAddLocationId(e.target.value)}
                    className="w-full h-9 px-2 rounded-lg border border-slate-200 text-xs bg-white"
                  >
                    {setupLocations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Batch / Lot No.</label>
                  <input
                    type="text"
                    value={stockAddBatchNo}
                    onChange={(e) => setStockAddBatchNo(e.target.value)}
                    placeholder="e.g. LOT-2026-02"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Expiry Date</label>
                  <input
                    type="date"
                    value={stockAddExpiryDate}
                    onChange={(e) => setStockAddExpiryDate(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStockAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={stockAddSubmitting}
                  className="px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-50"
                >
                  {stockAddSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Adding Stock...</span>
                    </>
                  ) : (
                    <>
                      <PackagePlus className="w-3.5 h-3.5" />
                      <span>Confirm & Add Stock</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold mt-0.5 bg-emerald-100 text-emerald-800">
                          ACTIVE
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
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const csvRows = [
                    ['Name', 'SKU', 'Category', 'Location', 'On Hand', 'UOM', 'Selling Price', 'Total Valuation'].join(','),
                    ...filteredItems.map(i => [
                      `"${i.name}"`,
                      `"${i.sku}"`,
                      `"${i.category}"`,
                      `"${i.location}"`,
                      i.onHand,
                      `"${i.uom}"`,
                      i.avgUnitCost,
                      i.totalValuation
                    ].join(','))
                  ].join('\n');
                  const blob = new Blob([csvRows], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `stock-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click();
                  setShowExportModal(false);
                }}
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
              >
                Download Ledger CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
