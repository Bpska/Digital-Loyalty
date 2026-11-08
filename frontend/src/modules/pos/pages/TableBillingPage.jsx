import { tenantStorageKey } from '@/shared/api/tenantStorage';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  UtensilsCrossed,
  Receipt,
  Users,
  Search,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Coffee,
  X,
  CreditCard,
  FileText,
  DollarSign,
  ChevronRight,
  RefreshCw,
  Sparkles,
  ShoppingBag,
  Printer,
  TrendingUp,
  Check,
  Zap,
  Flame,
  Plus
} from 'lucide-react';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

// Default tables if not initialized
const INITIAL_TABLES = [
  { id: 'tbl-1', code: '1', name: 'Table 1', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-2', code: '2', name: 'Table 2', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-3', code: '3', name: 'Table 3', seats: 6, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-4', code: '4', name: 'Table 4', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-5', code: '5', name: 'Table 5', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-6', code: '6', name: 'Table 6', seats: 6, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-7', code: '7', name: 'Table 7', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-8', code: '8', name: 'Table 8', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null }
];

export default function TableBillingPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [tables, setTables] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'OCCUPIED' | 'AVAILABLE'
  const [selectedTable, setSelectedTable] = useState(null);
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [toastMessage, setToastMessage] = useState(null);
  const [viewInvoice, setViewInvoice] = useState(null);

  // Manual GST % Rate state (Cashier can set any percentage)
  const [gstRate, setGstRate] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_pos_default_gst');
      return saved !== null ? Number(saved) : 5;
    } catch {
      return 5;
    }
  });

  const handleGstRateChange = (val) => {
    const rate = Math.max(0, Number(val) || 0);
    setGstRate(rate);
    try {
      localStorage.setItem('heylane_pos_default_gst', String(rate));
    } catch {}
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Load tables & recent invoices from storage
  const loadData = () => {
    try {
      const stored = localStorage.getItem(tenantStorageKey('heylane_cafe_tables'));
      if (stored) {
        setTables(JSON.parse(stored));
      } else {
        const restStored = localStorage.getItem(tenantStorageKey('heylane_restaurant_tables'));
        if (restStored) setTables(JSON.parse(restStored));
        else setTables(INITIAL_TABLES);
      }
    } catch (e) {
      setTables(INITIAL_TABLES);
    }

    try {
      const invoices = JSON.parse(localStorage.getItem(tenantStorageKey('heylane_invoices')) || '[]');
      setRecentInvoices(invoices.slice(0, 5));
    } catch {}
  };

  useEffect(() => {
    loadData();

    const handleStorageChange = (e) => {
      if (e.key === tenantStorageKey('heylane_cafe_tables') || e.key === tenantStorageKey('heylane_restaurant_tables') || e.key === tenantStorageKey('heylane_invoices')) {
        loadData();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('heylane_table_updated', loadData);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('heylane_table_updated', loadData);
    };
  }, []);

  // Auto-select first occupied table if none selected
  useEffect(() => {
    if (!selectedTable && tables.length > 0) {
      const firstWithOrder = tables.find((t) => t.status === 'OCCUPIED' && t.activeOrder?.items?.length > 0);
      if (firstWithOrder) setSelectedTable(firstWithOrder);
      else setSelectedTable(tables[0]);
    } else if (selectedTable) {
      // Keep selected table updated
      const updated = tables.find((t) => t.id === selectedTable.id);
      if (updated) setSelectedTable(updated);
    }
  }, [tables]);

  // Cashier clicks "Confirm Bill & Free Table"
  const handleConfirmBill = async (table) => {
    if (!table.activeOrder) {
      navigate(`/pos/bill?tableId=${encodeURIComponent(table.id)}&tableName=${encodeURIComponent(table.name)}`);
      return;
    }

    const subtotal = Number(table.activeOrder.subtotal) ||
      (table.activeOrder.items || []).reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 1), 0);
    const tax = Math.round((subtotal * (Number(gstRate) || 0)) / 100);
    const total = subtotal + tax;

    // Prepare bill payload for Subsection: "Bill"
    const pendingBillPayload = {
      tableId: table.id,
      tableName: table.name,
      area: table.area || 'Main Floor',
      guestCount: table.activeOrder.guestCount || table.seats,
      kotId: table.activeOrder.kotId,
      orderRef: table.activeOrder.orderRef,
      time: table.activeOrder.time,
      items: table.activeOrder.items || [],
      subtotal,
      gstRate: Number(gstRate) || 0,
      tax,
      total,
      notes: table.activeOrder.notes || ''
    };

    localStorage.setItem(tenantStorageKey('heylane_pending_bill'), JSON.stringify(pendingBillPayload));

    // ── TABLE BECOMES AVAILABLE IMMEDIATELY UPON CONFIRMING BILL ──
    const updatedTables = tables.map((t) =>
      t.id === table.id
        ? { ...t, status: 'AVAILABLE', activeOrder: null }
        : t
    );
    setTables(updatedTables);
    localStorage.setItem(tenantStorageKey('heylane_cafe_tables'), JSON.stringify(updatedTables));
    localStorage.setItem(tenantStorageKey('heylane_restaurant_tables'), JSON.stringify(updatedTables));

    try {
      await restaurantApi.updateTableStatus(table.id, 'AVAILABLE');
    } catch {}

    try {
      window.dispatchEvent(new Event('heylane_table_updated'));
      window.dispatchEvent(new Event('storage'));
    } catch {}

    navigate(`/pos/bill?tableId=${encodeURIComponent(table.id)}`);
  };

  // Filtered tables
  const filteredTables = tables.filter((t) => {
    const matchesFilter =
      filterMode === 'ALL'
        ? true
        : filterMode === 'OCCUPIED'
        ? t.status === 'OCCUPIED'
        : t.status === 'AVAILABLE';

    const cleanQuery = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !cleanQuery ||
      t.name.toLowerCase().includes(cleanQuery) ||
      (t.code && t.code.toLowerCase().includes(cleanQuery)) ||
      (t.activeOrder?.kotId && t.activeOrder.kotId.toLowerCase().includes(cleanQuery));

    return matchesFilter && matchesSearch;
  });

  // KPI Calculations
  const occupiedList = tables.filter((t) => t.status === 'OCCUPIED');
  const totalPendingBillAmount = occupiedList.reduce((sum, t) => sum + (Number(t.activeOrder?.total) || 0), 0);
  const totalCollectedToday = recentInvoices.reduce((sum, inv) => sum + (Number(inv.grandTotal) || 0), 0);

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 pb-28 font-sans select-none antialiased overflow-y-auto">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
            <span className="text-amber-700 font-bold">☕ Café Operations</span>
            <span>/</span>
            <span>2. POS & Billing System</span>
            <span>/</span>
            <span className="text-slate-700 font-bold">Tables</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Cashier Table Billing Desk
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Cashier Desk
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Select dining table to preview items and click <strong>Confirm Bill</strong> to free table and proceed to checkout.
          </p>
        </div>

        {/* Action Buttons: Direct Items Bill & Bill Checkout */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate('/pos/items')}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-extrabold rounded-xl shadow-2xs transition-colors"
            title="Create direct bill by picking items for counter/takeaway customer"
          >
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            <span>+ Counter Items Bill</span>
          </button>

          <button
            onClick={() => navigate('/pos/bill')}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-sm transition-all"
          >
            <Receipt className="w-4 h-4" />
            <span>Open Bill Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── TOAST NOTIFICATION ── */}
      {toastMessage && (
        <div className="mb-5 p-3.5 bg-emerald-600 text-white rounded-2xl flex items-center justify-center gap-2 text-xs font-bold shadow-md animate-in fade-in slide-in-from-top-1">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── CASHIER METRICS BAR ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center gap-4 shadow-2xs">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 font-bold shrink-0">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Tables Dining (Unbilled)
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-black text-slate-900 font-mono">{occupiedList.length} Tables</span>
              <span className="text-xs font-bold text-amber-600">Pending</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center gap-4 shadow-2xs">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Active Unbilled Amount
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-black text-emerald-700 font-mono">₹{totalPendingBillAmount}</span>
              <span className="text-xs text-slate-400 font-medium">in queue</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center gap-4 shadow-2xs">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-bold shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Today's Settlements
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-black text-slate-900 font-mono">₹{totalCollectedToday}</span>
              <span className="text-xs font-bold text-blue-600 font-mono">({recentInvoices.length} Bills)</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── TWO-COLUMN SPLIT CASHIER DESK LAYOUT ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ════════ LEFT COLUMN (7 COLS): TABLES SELECTION GRID ════════ */}
        <div className="lg:col-span-7 space-y-4">
          {/* Quick Search & Filter Pills */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                placeholder="Ask customer Table No (e.g. 1, 2, Table 3)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs font-bold">
              <button
                onClick={() => setFilterMode('ALL')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  filterMode === 'ALL'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                All ({tables.length})
              </button>

              <button
                onClick={() => setFilterMode('OCCUPIED')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                  filterMode === 'OCCUPIED'
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span>Needs Bill ({occupiedList.length})</span>
              </button>

              <button
                onClick={() => setFilterMode('AVAILABLE')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  filterMode === 'AVAILABLE'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900'
                }`}
              >
                Available ({tables.length - occupiedList.length})
              </button>
            </div>
          </div>

          {/* Table Cards Grid (Distinct Modern POS Tile Design) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {filteredTables.map((table) => {
              const isOccupied = table.status === 'OCCUPIED';
              const hasOrder = isOccupied && table.activeOrder;
              const isSelected = selectedTable?.id === table.id;

              return (
                <div
                  key={table.id}
                  onClick={() => setSelectedTable(table)}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between min-h-[145px] relative group ${
                    isOccupied
                      ? 'bg-amber-50/70 border-amber-300 hover:border-amber-500 shadow-2xs hover:shadow-xs'
                      : 'bg-white border-slate-200 hover:border-emerald-400 shadow-2xs'
                  } ${
                    isSelected
                      ? 'ring-2 ring-emerald-600 ring-offset-2 ring-offset-slate-50 border-emerald-600'
                      : ''
                  }`}
                >
                  {/* Card Top: Number badge + Guest count */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0 shadow-2xs ${
                          isOccupied
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {table.code || table.name.replace(/[^0-9]/g, '') || 'T'}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-slate-900 leading-tight">
                          {table.name}
                        </h4>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {table.area || 'Main Floor'}
                        </span>
                      </div>
                    </div>

                    <span className="flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-white/80 px-2 py-0.5 rounded-md border border-slate-200">
                      <Users className="w-3 h-3 text-slate-400" />
                      <span>{table.seats}</span>
                    </span>
                  </div>

                  {/* Card Middle: Active Bill or Available */}
                  <div className="my-2">
                    {hasOrder ? (
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-amber-800 block tracking-wider">
                            Active Bill
                          </span>
                          <span className="font-mono font-black text-base text-slate-900">
                            ₹{(() => {
                              const sub = Number(table.activeOrder.subtotal) || 0;
                              const tax = Math.round((sub * (Number(gstRate) || 0)) / 100);
                              return sub + tax;
                            })()}
                          </span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 font-extrabold">
                          {table.activeOrder.items?.length || 0} items
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                        <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                        <span>Ready • Available</span>
                      </div>
                    )}
                  </div>

                  {/* Card Bottom: Quick Click Prompt */}
                  <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px] font-extrabold">
                    <span className="text-slate-400">
                      {hasOrder ? table.activeOrder.kotId : 'No bill'}
                    </span>
                    <span
                      className={`flex items-center gap-0.5 ${
                        isOccupied ? 'text-amber-800' : 'text-slate-400'
                      }`}
                    >
                      <span>{hasOrder ? 'Inspect & Confirm' : 'Select'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ════════ RIGHT COLUMN (5 COLS): LIVE BILL PREVIEW & CONFIRMATION TERMINAL ════════ */}
        <div className="lg:col-span-5">
          <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm sticky top-6 space-y-4">
            {/* Terminal Header */}
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold shrink-0 ${
                    selectedTable?.status === 'OCCUPIED'
                      ? 'bg-amber-50 border border-amber-200 text-amber-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Receipt className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Cashier Terminal
                  </span>
                  <h3 className="text-lg font-black text-slate-900 leading-tight">
                    {selectedTable?.name || 'Select a Table'}
                  </h3>
                </div>
              </div>

              {selectedTable && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                    selectedTable.status === 'OCCUPIED'
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                  }`}
                >
                  {selectedTable.status === 'OCCUPIED' ? 'Needs Bill' : 'Available'}
                </span>
              )}
            </div>

            {/* Table Order Breakdown */}
            {selectedTable?.activeOrder && selectedTable.activeOrder.items?.length > 0 ? (
              <div className="space-y-4">
                {/* Meta details */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block uppercase font-bold">KOT Ticket</span>
                    <span className="font-mono font-extrabold text-slate-900">
                      {selectedTable.activeOrder.kotId}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block uppercase font-bold">Seated Time</span>
                    <span className="font-bold text-slate-800">
                      {selectedTable.activeOrder.time || '12:30 PM'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block uppercase font-bold">Guests</span>
                    <span className="font-bold text-slate-800">
                      {selectedTable.activeOrder.guestCount || selectedTable.seats} Guests
                    </span>
                  </div>
                </div>

                {/* Items List */}
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1 scrollbar-thin">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Ordered Dishes ({selectedTable.activeOrder.items.length})
                  </span>

                  {selectedTable.activeOrder.items.map((it, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs font-semibold"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded bg-emerald-100 text-emerald-900 font-black text-[11px] flex items-center justify-center shrink-0">
                          {it.qty}×
                        </span>
                        <span className="font-extrabold text-slate-900 truncate">{it.name}</span>
                      </div>
                      <span className="font-mono font-bold text-slate-900 shrink-0">
                        ₹{it.price * it.qty}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Manual GST Rate Configuration */}
                <div className="pt-3 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                      <span>GST Rate:</span>
                      <span className="text-[11px] font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        {gstRate}%
                      </span>
                    </label>
                    <span className="text-[10px] text-slate-400 font-medium">Select or enter manual %</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[0, 5, 12, 18, 28].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => handleGstRateChange(rate)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                          Number(gstRate) === rate
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {rate === 0 ? '0%' : `${rate}%`}
                      </button>
                    ))}

                    {/* Manual GST Input */}
                    <div className="flex items-center gap-1 ml-auto">
                      <span className="text-[11px] font-bold text-slate-500">Manual %:</span>
                      <div className="relative w-18">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={gstRate}
                          onChange={(e) => handleGstRateChange(e.target.value)}
                          className="w-full pr-5 pl-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 text-center focus:outline-none focus:border-emerald-600 focus:bg-white transition-colors"
                        />
                        <span className="absolute right-1.5 top-1 text-[11px] font-bold text-slate-400">%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Subtotal & Dynamic GST */}
                {(() => {
                  const previewSubtotal = Number(selectedTable.activeOrder.subtotal) ||
                    (selectedTable.activeOrder.items || []).reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 1), 0);
                  const previewTax = Math.round((previewSubtotal * (Number(gstRate) || 0)) / 100);
                  const previewTotal = previewSubtotal + previewTax;

                  return (
                    <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-500">
                        <span>Subtotal:</span>
                        <span className="font-bold text-slate-800 font-mono">
                          ₹{previewSubtotal}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>GST ({gstRate}%):</span>
                        <span className="font-bold text-slate-800 font-mono">
                          ₹{previewTax}
                        </span>
                      </div>
                      <div className="flex justify-between text-lg font-black text-slate-900 pt-2 border-t border-slate-100">
                        <span>Total Bill Due:</span>
                        <span className="font-mono text-emerald-700 text-xl">
                          ₹{previewTotal}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {/* ── BIG BUTTON: CONFIRM BILL & FREE TABLE ── */}
                <button
                  onClick={() => handleConfirmBill(selectedTable)}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-black text-sm rounded-2xl shadow-md shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all transform active:scale-98 tracking-wide uppercase"
                >
                  <Receipt className="w-4 h-4 stroke-[2.5]" />
                  <span>Confirm Bill & Free Table →</span>
                </button>
              </div>
            ) : (
              /* EMPTY STATE WHEN TABLE IS AVAILABLE */
              <div className="py-12 text-center text-slate-400 space-y-3">
                <Coffee className="w-12 h-12 mx-auto text-slate-300 stroke-[1.5]" />
                <div>
                  <h4 className="text-sm font-extrabold text-slate-800">
                    {selectedTable?.name || 'Select a Table'} is Available
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                    No active bill on this table right now. Pick an occupied table from the left to inspect its bill.
                  </p>
                </div>

                <div className="pt-3 flex flex-col gap-2">
                  <button
                    onClick={() => navigate('/pos/bill?tableId=COUNTER')}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold rounded-xl transition-colors"
                  >
                    + Direct Counter Sale
                  </button>

                  <button
                    onClick={() => navigate('/restaurant/tables')}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
                  >
                    Take New Order in Table & Orders
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── RECENT SETTLED BILLS QUICK STRIP (CASHIER HISTORY) ── */}
      {recentInvoices.length > 0 && (
        <div className="mt-8 bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h3 className="text-sm font-extrabold text-slate-900">
                Recently Settled Invoices Today ({recentInvoices.length})
              </h3>
            </div>
            <span className="text-xs text-slate-400">Past customer receipts</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {recentInvoices.map((inv, idx) => (
              <div
                key={idx}
                onClick={() => setViewInvoice(inv)}
                className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col justify-between cursor-pointer hover:border-slate-300 hover:bg-slate-100 transition-all text-xs"
              >
                <div className="flex items-start justify-between">
                  <span className="font-extrabold text-slate-900">{inv.tableName}</span>
                  <span className="font-mono text-[10px] text-slate-400 font-bold">{inv.invoiceNo}</span>
                </div>

                <div className="my-1.5 flex items-baseline justify-between">
                  <span className="font-mono font-black text-slate-900 text-sm">₹{inv.grandTotal}</span>
                  <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 uppercase">
                    {inv.paymentMode || 'PAID'}
                  </span>
                </div>

                <div className="text-[10px] text-slate-400 flex items-center justify-between border-t border-slate-200/60 pt-1">
                  <span>{inv.time}</span>
                  <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                    <span>View Bill</span>
                    <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── REPRINT / VIEW INVOICE MODAL ── */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-sm p-6 shadow-2xl relative text-slate-900">
            <button
              onClick={() => setViewInvoice(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center pb-3 border-b border-dashed border-slate-300 font-mono text-xs">
              <h4 className="font-black text-sm text-slate-900">{viewInvoice.branchName}</h4>
              <p className="text-[10px] text-slate-500">Invoice: {viewInvoice.invoiceNo}</p>
              <p className="text-[10px] text-slate-500">{viewInvoice.date} • {viewInvoice.time}</p>
            </div>

            <div className="py-3 font-mono text-xs space-y-1 border-b border-dashed border-slate-300">
              <div className="flex justify-between font-bold">
                <span>Table:</span>
                <span>{viewInvoice.tableName}</span>
              </div>
              {viewInvoice.items?.map((it, i) => (
                <div key={i} className="flex justify-between text-[11px] text-slate-600">
                  <span>{it.qty}× {it.name}</span>
                  <span>₹{it.price * it.qty}</span>
                </div>
              ))}
            </div>

            <div className="py-2 font-mono text-xs space-y-1">
              <div className="flex justify-between font-black text-sm text-slate-900">
                <span>Total:</span>
                <span>₹{viewInvoice.grandTotal}</span>
              </div>
              <div className="flex justify-between text-[11px] text-emerald-700 font-bold">
                <span>Status:</span>
                <span className="uppercase">{viewInvoice.paymentMode} (PAID)</span>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2 bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                onClick={() => setViewInvoice(null)}
                className="flex-1 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
