import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  UtensilsCrossed,
  Users,
  Clock,
  Receipt,
  Plus,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  DollarSign,
  Coffee,
  Building,
  ArrowRight,
  Printer,
  X,
  CreditCard
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';

import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

export default function RestaurantTablesFloorPlan() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // Floor switcher
  const [selectedFloor, setSelectedFloor] = useState('ground');
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [filterStatus, setFilterStatus] = useState('ALL');

  useEffect(() => {
    async function loadFloorPlan() {
      try {
        if (!activeBranch?.id) return;
        const setup = await restaurantApi.getFloorPlan(activeBranch.id);
        if (setup?.tables && setup.tables.length > 0) {
          const list = setup.tables.map((t) => ({
            id: t.id,
            name: t.name || t.code || `Table ${t.number || ''}`,
            floor: t.section?.toLowerCase() || 'ground',
            seats: t.capacity || 4,
            status: t.activeSession ? 'OCCUPIED' : 'FREE',
            bill: Number(t.activeSession?.currentTotal || 0),
            time: t.activeSession ? 15 : 0,
            server: t.activeSession?.serverName || null,
            kotCount: t.activeSession?.kotCount || 0,
            items: t.activeSession?.itemsSummary || ''
          }));
          setTables(list);
          setSelectedTable(list[0]);
        }
      } catch (err) {
        console.warn('Could not load floor plan:', err);
      }
    }
    loadFloorPlan();
  }, [activeBranch?.id]);

  // Running totals
  const totalOccupied = tables.filter((t) => t.status === 'OCCUPIED').length;
  const totalBilled = tables.filter((t) => t.status === 'BILL_PRINTED').length;
  const totalReserved = tables.filter((t) => t.status === 'RESERVED').length;
  const totalFree = tables.filter((t) => t.status === 'FREE').length;
  const runningRevenue = tables.reduce((sum, t) => sum + t.bill, 0);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'OCCUPIED':
        return <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 font-bold text-[10px]">Occupied</span>;
      case 'BILL_PRINTED':
        return <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold text-[10px]">Bill Printed</span>;
      case 'RESERVED':
        return <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-bold text-[10px]">Reserved</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">Available</span>;
    }
  };

  const filteredTables = tables.filter((t) => {
    if (filterStatus === 'ALL') return true;
    return t.status === filterStatus;
  });

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20">
              Spice Route Kitchen & Café
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-[11px] text-slate-400">Live Dine-In Floor Engine</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">
            Dining Hall Floor Plan & Live Tables
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor real-time table occupancy, running bills, active KOT counts, and expediter dispatches.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-100 dark:bg-slate-800/80 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80">
            <span className="text-[10px] text-slate-400 block uppercase font-medium">Running Floor Sales</span>
            <span className="text-base font-bold text-teal-600 dark:text-teal-400 font-mono">
              ₹{runningRevenue.toLocaleString('en-IN')}.00
            </span>
          </div>

          <button
            onClick={() => navigate('/restaurant/live-orders')}
            className="px-3.5 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-850 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Clock className="w-4 h-4 text-amber-400" />
            <span>Live KOT Kanban</span>
          </button>
        </div>
      </div>

      {/* Floor Selection & Quick Stats Ribbon */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Floor tabs */}
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
            {[
              { id: 'ground', label: 'Ground Floor AC', count: '14 tables' },
              { id: 'rooftop', label: 'Rooftop Terrace', count: '10 tables' },
              { id: 'takeaway', label: 'Takeaway Counters', count: '6 desks' }
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setSelectedFloor(f.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  selectedFloor === f.id
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-white'
                }`}
              >
                <span>{f.label}</span>
                <span className="text-[10px] opacity-75 font-normal">({f.count})</span>
              </button>
            ))}
          </div>

          {/* Status filters */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            {[
              { id: 'ALL', label: 'All Tables', count: tables.length },
              { id: 'OCCUPIED', label: 'Occupied', count: totalOccupied },
              { id: 'BILL_PRINTED', label: 'Billed', count: totalBilled },
              { id: 'FREE', label: 'Free', count: totalFree },
              { id: 'RESERVED', label: 'Reserved', count: totalReserved }
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => setFilterStatus(st.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  filterStatus === st.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                {st.label} ({st.count})
              </button>
            ))}
          </div>
        </div>

        {/* Dense KPI Counter Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 uppercase tracking-wider block">Total Tables</span>
            <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">14 Tables</span>
            <span className="text-[10px] text-slate-400">100% capacity</span>
          </div>

          <div className="p-3 bg-teal-500/10 rounded-xl border border-teal-500/20">
            <span className="text-[11px] text-teal-600 dark:text-teal-400 uppercase tracking-wider font-semibold block">Occupied</span>
            <span className="text-xl font-bold text-teal-600 dark:text-teal-300 mt-1 block">{totalOccupied} Tables</span>
            <span className="text-[10px] text-teal-500 font-semibold">{Math.round((totalOccupied / 14) * 100)}% seated</span>
          </div>

          <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20">
            <span className="text-[11px] text-amber-600 dark:text-amber-400 uppercase tracking-wider font-semibold block">Bill Printed</span>
            <span className="text-xl font-bold text-amber-600 dark:text-amber-300 mt-1 block">{totalBilled} Tables</span>
            <span className="text-[10px] text-amber-500 font-semibold">Awaiting settlement</span>
          </div>

          <div className="p-3 bg-purple-500/10 rounded-xl border border-purple-500/20">
            <span className="text-[11px] text-purple-600 dark:text-purple-400 uppercase tracking-wider font-semibold block">Reserved</span>
            <span className="text-xl font-bold text-purple-600 dark:text-purple-300 mt-1 block">{totalReserved} Tables</span>
            <span className="text-[10px] text-purple-400">Next due 19:30</span>
          </div>

          <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 uppercase tracking-wider font-semibold block">Available Free</span>
            <span className="text-xl font-bold text-emerald-600 dark:text-emerald-300 mt-1 block">{totalFree} Tables</span>
            <span className="text-[10px] text-emerald-500 font-semibold">Ready to seat</span>
          </div>
        </div>
      </div>

      {/* Main Floor Plan Grid & Table Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ================= LEFT / CENTER: TABLES GRID (8 COLS) ================= */}
        <div className="lg:col-span-8">
          {filteredTables.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-white dark:bg-slate-900">
              <UtensilsCrossed className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No tables configured</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Configure your restaurant dining sections and table numbers to begin live floor management.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredTables.map((table) => {
                const isSelected = selectedTable?.id === table.id;
                const isOccupied = table.status === 'OCCUPIED';
                const isBilled = table.status === 'BILL_PRINTED';

                return (
                  <div
                    key={table.id}
                    onClick={() => setSelectedTable(table)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between h-44 ${
                      isSelected
                        ? 'border-teal-500 bg-teal-950/20 shadow-lg shadow-teal-950/30 ring-2 ring-teal-500/30'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900 dark:text-white font-mono">
                          {table.name}
                        </span>
                        {getStatusBadge(table.status)}
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <Users className="w-3.5 h-3.5" />
                        <span>{table.seats} Seater</span>
                        {table.server && (
                          <>
                            <span>•</span>
                            <span className="text-slate-400 truncate">{table.server}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {isOccupied || isBilled ? (
                  <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <div className="flex items-center justify-between text-slate-400 text-[11px]">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{table.time}m elapsed</span>
                      </span>
                      <span className="font-mono text-teal-400 font-bold">{table.kotCount} KOTs</span>
                    </div>

                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-[11px] text-slate-500">Bill Total:</span>
                      <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                        ₹{table.bill}.00
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center py-2 text-xs text-slate-400">
                    {table.status === 'RESERVED' ? (
                      <span className="text-purple-400 font-semibold">{table.guestName}</span>
                    ) : (
                      <span>Tap to Seat Guests</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
            </div>
          )}
        </div>

        {/* ================= RIGHT: SELECTED TABLE INSPECTOR (4 COLS) ================= */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-4">
          {selectedTable ? (
            <>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white font-mono">
                    {selectedTable.name}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Ground Floor AC • {selectedTable.seats} Pax Capacity
                  </span>
                </div>
                {getStatusBadge(selectedTable.status)}
              </div>

              {selectedTable.status === 'OCCUPIED' || selectedTable.status === 'BILL_PRINTED' ? (
                <>
                  {/* Table details */}
                  <div className="space-y-2 text-xs bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between text-slate-500">
                      <span>Captain Assigned:</span>
                      <span className="text-slate-900 dark:text-white font-semibold">{selectedTable.server}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Dining Duration:</span>
                      <span className="text-slate-900 dark:text-white font-mono">{selectedTable.time} mins</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Active KOT Batches:</span>
                      <span className="text-teal-400 font-mono font-bold">{selectedTable.kotCount} Tickets</span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-bold text-sm">
                      <span className="text-slate-900 dark:text-white">Running Total:</span>
                      <span className="text-teal-600 dark:text-teal-400 font-mono">₹{selectedTable.bill}.00</span>
                    </div>
                  </div>

                  {/* KOT items summary */}
                  {selectedTable.items && (
                    <div className="text-xs">
                      <span className="text-slate-500 uppercase tracking-wider text-[10px] font-bold block mb-1">
                        Active Kitchen Items
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 font-mono text-[11px]">
                        {selectedTable.items}
                      </p>
                    </div>
                  )}

                  {/* Operational actions */}
                  <div className="space-y-2 pt-2">
                    <button
                      onClick={() => navigate(`/restaurant/tables/${selectedTable.id}/order`)}
                      className="w-full py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-teal-900/20 transition-all"
                    >
                      <UtensilsCrossed className="w-4 h-4" />
                      <span>Take Order / Add Items (F9)</span>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          setTables((prev) =>
                            prev.map((t) => (t.id === selectedTable.id ? { ...t, status: 'BILL_PRINTED' } : t))
                          );
                        }}
                        className="py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl text-xs flex items-center justify-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5 text-slate-400" />
                        <span>Print Bill</span>
                      </button>

                      <button
                        onClick={() => {
                          setTables((prev) =>
                            prev.map((t) => (t.id === selectedTable.id ? { ...t, status: 'FREE', bill: 0, items: '' } : t))
                          );
                        }}
                        className="py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Settle & Clear</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">Table is Available</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Assign party of up to {selectedTable.seats} guests</p>
                  </div>
                  <button
                    onClick={() => {
                      setTables((prev) =>
                        prev.map((t) =>
                          t.id === selectedTable.id
                            ? { ...t, status: 'OCCUPIED', server: 'Rajesh M.', time: 1 }
                            : t
                        )
                      );
                    }}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs"
                  >
                    Open Table for Guests
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 text-slate-400 text-xs">
              Select a table from the floor grid to inspect
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
