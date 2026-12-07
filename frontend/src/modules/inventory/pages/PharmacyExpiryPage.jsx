import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  ShieldCheck,
  FileText,
  RotateCcw,
  Download,
  Search,
  Filter,
  CheckCircle2,
  Trash2,
  Boxes,
  HelpCircle,
  X,
  BadgeAlert,
  ArrowRight,
  Loader2,
  RefreshCw,
  Plus
} from 'lucide-react';
import { billingApi } from '@/modules/inventory/api/inventoryApi';

export default function PharmacyExpiryPage() {
  const navigate = useNavigate();
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeBucket, setActiveBucket] = useState('ALL'); // 'ALL' | 'EXPIRED' | '0_30_DAYS' | '31_60_DAYS' | '61_90_DAYS'
  const [search, setSearch] = useState('');
  const [selectedBatchForRtv, setSelectedBatchForRtv] = useState(null);
  const [rtvQty, setRtvQty] = useState('');
  const [rtvReason, setRtvReason] = useState('Expiring Stock Return');
  const [submittingRtv, setSubmittingRtv] = useState(false);
  const [successToast, setSuccessToast] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadBatches = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const data = await billingApi.getStockBatches();
      const list = Array.isArray(data) ? data : (data?.data || []);
      setBatches(list);
    } catch (e) {
      console.warn('Pharmacy expiry load error:', e);
      setErrorMessage(e?.response?.data?.message || e?.message || 'Could not load batch records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBatches();
  }, []);

  // Filtered batches
  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      if (activeBucket !== 'ALL' && b.bucket !== activeBucket) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          b.drugName?.toLowerCase().includes(q) ||
          b.batchNo?.toLowerCase().includes(q) ||
          b.sku?.toLowerCase().includes(q) ||
          b.supplierName?.toLowerCase().includes(q)
        );
      }
      return true;
    }).sort((a, b) => (a.fefoRank || 0) - (b.fefoRank || 0));
  }, [batches, activeBucket, search]);

  // Aggregates
  const totalAtRiskValuation = useMemo(() => {
    return batches.reduce((sum, b) => sum + (Number(b.atRiskValuation) || 0), 0);
  }, [batches]);

  const expiredCount = useMemo(() => batches.filter(b => b.bucket === 'EXPIRED').length, [batches]);
  const near30Count = useMemo(() => batches.filter(b => b.bucket === '0_30_DAYS').length, [batches]);
  const near60Count = useMemo(() => batches.filter(b => b.bucket === '31_60_DAYS').length, [batches]);

  const handleMarkQuarantine = async (batchId) => {
    try {
      await billingApi.quarantineBatch(batchId);
      setSuccessToast(`Batch quarantined successfully.`);
      setTimeout(() => setSuccessToast(''), 3000);
      setBatches(prev => prev.map(b => {
        if (b.id === batchId) {
          return { ...b, rtvStatus: 'QUARANTINED', location: 'Quarantine Bay Q-1' };
        }
        return b;
      }));
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to quarantine batch.');
    }
  };

  const handleOpenRtv = (batch) => {
    setSelectedBatchForRtv(batch);
    setRtvQty(String(batch.units || 1));
  };

  const handleConfirmRtv = async (e) => {
    e.preventDefault();
    if (!selectedBatchForRtv) return;
    const qty = Number(rtvQty);
    if (!qty || qty <= 0) return;

    setSubmittingRtv(true);
    try {
      await billingApi.rtvBatch(selectedBatchForRtv.id, {
        qty,
        reason: rtvReason,
      });

      setSuccessToast(`RTV Write-off processed for ${qty} ${selectedBatchForRtv.uom}.`);
      setTimeout(() => setSuccessToast(''), 4000);
      setSelectedBatchForRtv(null);
      await loadBatches();
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to process RTV.');
    } finally {
      setSubmittingRtv(false);
    }
  };

  return (
    <div className="owner-page-container w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Top Banner and Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <PageBreadcrumbTrail className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1">
            <span>Inventory Quality & Compliance</span>
            <span className="text-slate-400">/</span>
            <span className="text-teal-700">Batch Expiry & FEFO</span>
          </PageBreadcrumbTrail>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Pharmacy & Retail Expiry Management
            </h1>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-teal-100 text-teal-800">
              FEFO AUTO-DISPATCH
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            First-Expiry First-Out (FEFO) schedule, near-expiry risk audit, Return-to-Vendor (RTV) slips, and regulatory segregation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadBatches}
            disabled={loading}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs shadow-sm transition-colors"
            title="Refresh Batches"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-teal-600' : ''}`} />
          </button>
          <button
            onClick={() => navigate('/inventory/grn')}
            className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Inward New Batch (GRN)</span>
          </button>
        </div>
      </div>

      {successToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-sm animate-in slide-in-from-top">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast('')} className="text-emerald-700 hover:text-emerald-900 font-bold">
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

      {/* 4 Risk KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white border border-rose-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-700">
              Already Expired
            </span>
            <div className="w-8 h-8 rounded bg-rose-50 text-rose-700 flex items-center justify-center">
              <BadgeAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-900 font-mono mt-2">
            {expiredCount} <span className="text-sm font-normal text-slate-500">Batches</span>
          </div>
          <div className="text-xs text-rose-600 font-medium mt-1">
            Immediate Quarantine & RTV Required
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-amber-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              Expiring &lt; 30 Days
            </span>
            <div className="w-8 h-8 rounded bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-900 font-mono mt-2">
            {near30Count} <span className="text-sm font-normal text-slate-500">Batches</span>
          </div>
          <div className="text-xs text-amber-700 font-medium mt-1">
            Push for rapid dispense or vendor exchange
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Expiring 31–60 Days
            </span>
            <div className="w-8 h-8 rounded bg-slate-100 text-slate-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono mt-2">
            {near60Count} <span className="text-sm font-normal text-slate-500">Batches</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Prioritize on billing terminals
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total At-Risk Stock Value
            </span>
            <div className="w-8 h-8 rounded bg-teal-50 text-teal-700 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono mt-2">
            ₹{totalAtRiskValuation.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-teal-700 font-semibold mt-1">
            Protected under vendor warranty
          </div>
        </div>
      </div>

      {/* Main Table and Filter Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        {/* Filtering Ribbon */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            {[
              { id: 'ALL', label: 'All Tracked Batches' },
              { id: 'EXPIRED', label: 'Expired Stock' },
              { id: '0_30_DAYS', label: '0–30 Days (Critical)' },
              { id: '31_60_DAYS', label: '31–60 Days' },
              { id: '61_90_DAYS', label: '61+ Days' },
            ].map((bucket) => (
              <button
                key={bucket.id}
                onClick={() => setActiveBucket(bucket.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  activeBucket === bucket.id
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {bucket.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by drug name, batch #, SKU..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-teal-600 focus:bg-white"
            />
          </div>
        </div>

        {/* Batches Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                <th className="px-3 py-2.5">FEFO Rank</th>
                <th className="px-3 py-2.5">Product / Medicine</th>
                <th className="px-3 py-2.5">Batch / Lot #</th>
                <th className="px-3 py-2.5">Expiry Date</th>
                <th className="px-3 py-2.5 text-center">Remaining</th>
                <th className="px-3 py-2.5 text-right">On Hand Units</th>
                <th className="px-3 py-2.5 text-right">Cost Value (₹)</th>
                <th className="px-3 py-2.5">Location</th>
                <th className="px-3 py-2.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-teal-600 mb-2" />
                    <p>Scanning stock batches and expiry dates...</p>
                  </td>
                </tr>
              ) : filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-16 text-center text-slate-400 space-y-2">
                    <ShieldCheck className="w-10 h-10 mx-auto text-teal-600 mb-2" />
                    <p className="font-semibold text-slate-700 text-sm">No batch-tracked or expiring items found</p>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      Items inwarded with batch numbers and expiry dates via Goods Receipt or Add Item will automatically appear here with FEFO rankings.
                    </p>
                    <button
                      onClick={() => navigate('/inventory/grn')}
                      className="mt-3 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold shadow hover:bg-teal-800"
                    >
                      + Inward Batch via GRN
                    </button>
                  </td>
                </tr>
              ) : (
                filteredBatches.map((b) => {
                  const isExpired = b.bucket === 'EXPIRED';
                  const isCritical = b.bucket === '0_30_DAYS';
                  const isQuarantined = b.rtvStatus === 'QUARANTINED';

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-3 py-3 font-mono font-bold text-teal-800">
                        #{b.fefoRank}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-slate-900">{b.drugName}</div>
                        <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                          <span>{b.sku}</span>
                          <span>•</span>
                          <span className="text-teal-700">{b.scheduleType}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono font-bold text-slate-900">
                        {b.batchNo}
                      </td>
                      <td className="px-3 py-3 font-mono font-medium">
                        {b.expiryDate}
                      </td>
                      <td className="px-3 py-3 text-center">
                        {isExpired ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                            EXPIRED
                          </span>
                        ) : isCritical ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            {b.daysRemaining} Days
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                            {b.daysRemaining} Days
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-slate-900">
                        {b.units} <span className="text-[10px] font-normal text-slate-400">{b.uom}</span>
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-slate-900">
                        ₹{Number(b.atRiskValuation || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {b.location}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {!isQuarantined ? (
                            <button
                              onClick={() => handleMarkQuarantine(b.id)}
                              className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold border border-amber-200"
                              title="Move to quarantine rack"
                            >
                              Quarantine
                            </button>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                              QUARANTINED
                            </span>
                          )}

                          <button
                            onClick={() => handleOpenRtv(b)}
                            className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-800 text-[11px] font-semibold border border-rose-200"
                            title="Return to vendor"
                          >
                            RTV Write-Off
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

      {/* RTV Modal */}
      {selectedBatchForRtv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <form onSubmit={handleConfirmRtv} className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Return to Vendor (RTV) Write-Off</h3>
              <button type="button" onClick={() => setSelectedBatchForRtv(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg space-y-1">
              <div>Item: <strong className="text-slate-900">{selectedBatchForRtv.drugName}</strong></div>
              <div>Batch: <strong className="font-mono text-slate-900">{selectedBatchForRtv.batchNo}</strong></div>
              <div>Available in stock: <strong className="font-mono text-teal-800">{selectedBatchForRtv.units} {selectedBatchForRtv.uom}</strong></div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 uppercase">Quantity to Return *</label>
              <input
                type="number"
                min="1"
                max={selectedBatchForRtv.units}
                required
                value={rtvQty}
                onChange={(e) => setRtvQty(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono font-bold"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 uppercase">Reason for Return</label>
              <select
                value={rtvReason}
                onChange={(e) => setRtvReason(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="Expiring Stock Return">Expiring Stock Return (Within Warranty)</option>
                <option value="Damaged / Broken Packaging">Damaged / Broken Packaging</option>
                <option value="Batch Recall by Manufacturer">Batch Recall by Manufacturer</option>
                <option value="Quality Inspection Failure">Quality Inspection Failure</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedBatchForRtv(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingRtv}
                className="px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 flex items-center gap-1.5"
              >
                {submittingRtv && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm RTV Write-Off</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
