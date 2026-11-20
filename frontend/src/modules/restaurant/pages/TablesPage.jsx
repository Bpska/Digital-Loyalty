import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Utensils,
  UtensilsCrossed,
  Users,
  QrCode,
  Plus,
  Search,
  AlertCircle,
  X,
  Download,
  Coffee,
  Receipt,
  Layers,
  ChefHat
} from 'lucide-react';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '../api/restaurantApi';
import { useAuthStore } from '@/shared/store/authStore';

export default function TablesPage() {
  const businessId = useAuthStore((s) => s.user?.businessId || s.user?.business?.id);
  const branchId = useMockSessionStore((s) => s.getActiveBranch()?.id);
  return <ScopedTablesPage key={`${businessId}:${branchId}`} />;
}

function ScopedTablesPage() {
  const navigate = useNavigate();
  const branch = useMockSessionStore((s) => s.getActiveBranch());
  const [tables, setTables] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const load = async () => {
    if (!branch?.id) return;
    try {
      const response = await restaurantApi.getTables({ branchId: branch.id });
      setTables(response.data ?? response);
    } catch (e) {
      setError(e.message || 'Could not load tables');
    }
  };

  useEffect(() => {
    let active = true;
    setTables([]);
    setQr(null);

    const refresh = async () => {
      try {
        if (!branch?.id) return;
        const response = await restaurantApi.getTables({ branchId: branch.id });
        if (active) {
          setTables(response.data ?? response);
          setError('');
        }
      } catch (e) {
        if (active) {
          setTables([]);
          setError(e.message || 'Could not load tables');
        }
      }
    };

    refresh();
    const timer = setInterval(refresh, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [branch?.id]);

  const run = async (action) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
      await load();
    } catch (e) {
      setError(e.message || 'Changes could not be saved');
    } finally {
      setBusy(false);
    }
  };

  const showQr = (table) =>
    run(async () => {
      const response = await restaurantApi.getTableQr(table.id);
      const data = response.data ?? response;
      setQr({ ...data, image: await QRCode.toDataURL(data.qrPayload) });
    });

  // Stats calculation
  const totalCount = tables.length;
  const occupiedCount = tables.filter((t) => t.status === 'OCCUPIED' || !!t.activeSession).length;
  const availableCount = tables.filter((t) => t.status === 'AVAILABLE' && !t.activeSession).length;
  const reservedCount = tables.filter((t) => t.status === 'RESERVED').length;

  // Filtered tables
  const filteredTables = useMemo(() => {
    return tables.filter((table) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'AVAILABLE' && table.status === 'AVAILABLE' && !table.activeSession) ||
        (statusFilter === 'OCCUPIED' && (table.status === 'OCCUPIED' || !!table.activeSession)) ||
        (statusFilter === 'RESERVED' && table.status === 'RESERVED');

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        table.name?.toLowerCase().includes(q) ||
        table.code?.toLowerCase().includes(q) ||
        table.area?.toLowerCase().includes(q);

      return matchesStatus && matchesSearch;
    });
  }, [tables, statusFilter, searchQuery]);

  return (
    <main className="w-full min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 pb-28 font-sans select-none antialiased overflow-y-auto">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
            <span className="text-emerald-800 font-bold">☕ Café Operations</span>
            <span>/</span>
            <span>4. Table Management</span>
            <span>/</span>
            <span className="text-slate-700 font-bold">Table & Orders</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Table & Orders Floor
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold uppercase shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              {branch?.name || 'Main Branch'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Live dining floor overview. View all tables, check live occupancy, take orders, and manage diner sessions.
          </p>
        </div>

        {/* Action Shortcuts */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/cafe/tables"
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl shadow-2xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-700" />
            <span>Create Table</span>
          </Link>

          <Link
            to="/pos/tables"
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold rounded-xl shadow-xs transition-colors"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Table Billing Desk</span>
          </Link>

          <Link
            to="/restaurant/live-orders"
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-800 text-xs font-bold rounded-xl shadow-2xs transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-emerald-700" />
            <span>Live Orders</span>
          </Link>

          <Link
            to="/restaurant/kds"
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-800 text-xs font-bold rounded-xl shadow-2xs transition-colors"
          >
            <ChefHat className="w-3.5 h-3.5 text-emerald-700" />
            <span>Kitchen KDS</span>
          </Link>
        </div>
      </div>

      {/* ── ERROR ALERT ── */}
      {error && (
        <div role="alert" className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center justify-between text-xs font-bold shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-rose-500 hover:text-rose-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── STATS COUNTER BAR ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Tables
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-900 font-mono">{totalCount}</span>
            <Utensils className="w-4 h-4 text-slate-400" />
          </div>
        </div>

        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs bg-emerald-50/20">
          <span className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider block">
            Available
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-emerald-700 font-mono">{availableCount}</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
          </div>
        </div>

        <div className="bg-white border border-amber-200/80 rounded-2xl p-4 shadow-2xs bg-amber-50/20">
          <span className="text-[10px] font-extrabold text-amber-800 uppercase tracking-wider block">
            Occupied / Seated
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-amber-700 font-mono">{occupiedCount}</span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-amber-200 animate-pulse" />
          </div>
        </div>

        <div className="bg-white border border-purple-200/80 rounded-2xl p-4 shadow-2xs bg-purple-50/20">
          <span className="text-[10px] font-extrabold text-purple-800 uppercase tracking-wider block">
            Reserved
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-purple-700 font-mono">{reservedCount}</span>
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 ring-2 ring-purple-200" />
          </div>
        </div>
      </div>

      {/* ── FILTER & SEARCH TOOLBAR ── */}
      <div className="bg-white border border-emerald-950/10 rounded-2xl p-4 shadow-2xs mb-6 flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by table name, code, or floor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
          />
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto scrollbar-none pb-1 md:pb-0">
          {[
            { id: 'ALL', label: `All Tables (${totalCount})` },
            { id: 'AVAILABLE', label: `Available (${availableCount})` },
            { id: 'OCCUPIED', label: `Occupied (${occupiedCount})` },
            { id: 'RESERVED', label: `Reserved (${reservedCount})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                statusFilter === tab.id
                  ? 'bg-emerald-800 text-white shadow-xs font-extrabold ring-1 ring-emerald-900'
                  : 'bg-emerald-50/70 hover:bg-emerald-100/90 text-emerald-900 border border-emerald-200/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── ALL TABLES FLOOR GRID ── */}
      {filteredTables.length === 0 ? (
        <div className="py-20 text-center bg-white border-2 border-dashed border-emerald-200 rounded-3xl p-6">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center mx-auto shadow-2xs mb-2">
            <UtensilsCrossed className="w-7 h-7 stroke-[1.5]" />
          </div>
          <h4 className="text-sm font-black text-slate-800">No tables match your filter</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
            {searchQuery || statusFilter !== 'ALL'
              ? 'Try adjusting your search query or status filter to see more dining tables.'
              : 'No dining tables created yet. Click "Create Table" to set up your dining floor.'}
          </p>
          <Link
            to="/cafe/tables"
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold rounded-xl shadow-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Table</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4.5">
          {filteredTables.map((table) => {
            const isOccupied = table.status === 'OCCUPIED' || !!table.activeSession;
            const isReserved = table.status === 'RESERVED';
            const isAvailable = !isOccupied && !isReserved;

            return (
              <article
                key={table.id}
                className={`bg-white border-2 rounded-2xl p-5 flex flex-col justify-between transition-all duration-150 min-h-[220px] shadow-2xs hover:shadow-md ${
                  isOccupied
                    ? 'border-amber-300 bg-amber-50/15'
                    : isReserved
                    ? 'border-purple-300 bg-purple-50/15'
                    : 'border-emerald-200/80 hover:border-emerald-400'
                }`}
              >
                <div>
                  {/* Card Header: Table Code & Status Selector */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center font-mono font-black text-sm shrink-0 shadow-2xs border ${
                          isOccupied
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : isReserved
                            ? 'bg-purple-100 text-purple-900 border-purple-300'
                            : 'bg-emerald-100/80 text-emerald-900 border-emerald-200'
                        }`}
                      >
                        {table.code || table.name.replace(/[^0-9]/g, '') || '01'}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-black text-base text-slate-900 truncate leading-snug">
                          {table.name}
                        </h2>
                        <span className="text-[11px] font-bold text-slate-500 block truncate">
                          {table.area || 'Ground Floor'}
                        </span>
                      </div>
                    </div>

                    {/* Status Dropdown */}
                    <select
                      aria-label={`Status for ${table.name}`}
                      disabled={busy || !!table.activeSession}
                      value={table.status}
                      onChange={(e) => run(() => restaurantApi.updateTableStatus(table.id, e.target.value))}
                      className={`text-[10px] font-extrabold px-2 py-1 rounded-lg border focus:outline-none transition-colors cursor-pointer ${
                        isOccupied
                          ? 'bg-amber-50 text-amber-900 border-amber-300 focus:border-amber-500'
                          : isReserved
                          ? 'bg-purple-50 text-purple-900 border-purple-300 focus:border-purple-500'
                          : 'bg-emerald-50 text-emerald-900 border-emerald-200 focus:border-emerald-500'
                      }`}
                    >
                      <option value="AVAILABLE">AVAILABLE</option>
                      <option value="OCCUPIED">OCCUPIED</option>
                      <option value="RESERVED">RESERVED</option>
                      <option value="OUT_OF_SERVICE">OUT OF SERVICE</option>
                    </select>
                  </div>

                  {/* Capacity & Session details */}
                  <div className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-slate-50 border border-slate-100 mb-3">
                    <span className="flex items-center gap-1.5 font-bold text-slate-600">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>{table.capacity || 4} Seats</span>
                    </span>

                    {table.activeSession ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                        Active Session
                      </span>
                    ) : (
                      <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                        Ready
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions Toolbar */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/restaurant/tables/${table.id}/order`}
                      className="flex-1 py-2 bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 text-center"
                    >
                      <UtensilsCrossed className="w-3.5 h-3.5" />
                      <span>Take Order</span>
                    </Link>

                    <button
                      disabled={busy}
                      onClick={() => showQr(table)}
                      className="px-2.5 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold transition-colors flex items-center gap-1 shadow-2xs"
                      title="Generate Diner Self-Order QR"
                    >
                      <QrCode className="w-3.5 h-3.5 text-emerald-700" />
                      <span>QR</span>
                    </button>
                  </div>

                  {/* Secondary Table Actions */}
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 pt-1">
                    <Link
                      to="/cafe/tables"
                      className="hover:text-emerald-800 flex items-center gap-1 transition-colors text-[11px]"
                    >
                      <span>Manage Settings</span>
                    </Link>

                    {table.activeSession && (
                      <button
                        disabled={busy}
                        onClick={() => run(() => restaurantApi.closeSession(table.activeSession.id))}
                        className="text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md font-extrabold text-[10px] transition-colors"
                      >
                        Close Session
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ── QR CODE MODAL DIALOG ── */}
      {qr && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-2xl max-w-sm w-full border border-emerald-100 text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="text-left">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Diner Self-Order QR
                </span>
                <h3 className="text-base font-black text-slate-900">
                  {qr.tableName} {qr.tableCode ? `(${qr.tableCode})` : ''}
                </h3>
              </div>
              <button
                onClick={() => setQr(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-center shadow-inner">
              <img
                src={qr.image}
                alt={`Order QR for ${qr.tableName}`}
                className="w-48 h-48 rounded-xl object-contain shadow-2xs"
              />
            </div>

            <p className="text-[11px] text-slate-500 break-all bg-emerald-50 border border-emerald-200/60 p-2.5 rounded-xl font-mono text-left">
              {qr.qrPayload}
            </p>

            <div className="flex items-center gap-2 pt-1">
              <a
                download={`table-${qr.tableCode || qr.tableName}.png`}
                href={qr.image}
                className="flex-1 py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>Download QR</span>
              </a>

              <button
                onClick={() => setQr(null)}
                className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
