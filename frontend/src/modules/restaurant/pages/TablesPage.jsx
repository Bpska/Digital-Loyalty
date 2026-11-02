import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { UtensilsCrossed, Users, Clock, RefreshCw, CheckCircle2, ArrowRight } from 'lucide-react';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { useFloor } from '../hooks/useFloor';
import EmptyNotice from '../components/EmptyNotice';

export default function RestaurantTablesFloorPlan() {
  const navigate = useNavigate();
  const activeBranch = useMockSessionStore((state) => state.getActiveBranch());
  const { tables, sessions, loading, error: loadError, reload } = useFloor(activeBranch?.id);

  const [selectedId, setSelectedId] = useState(null);
  const [selectedArea, setSelectedArea] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [guestCount, setGuestCount] = useState(2);
  const [transferTo, setTransferTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const sessionByTable = new Map(sessions.map((s) => [s.tableId, s]));
  const list = tables.map((t) => {
    const session = sessionByTable.get(t.id) || null;
    return {
      ...t,
      area: t.area || 'Main',
      session,
      status: session ? 'OCCUPIED' : 'FREE',
      minutes: session ? Math.max(0, Math.floor((Date.now() - new Date(session.openedAt).getTime()) / 60000)) : 0
    };
  });

  const areas = [...new Set(list.map((t) => t.area))];
  const inArea = list.filter((t) => selectedArea === 'ALL' || t.area === selectedArea);
  const totalOccupied = inArea.filter((t) => t.status === 'OCCUPIED').length;
  const totalFree = inArea.filter((t) => t.status === 'FREE').length;
  const filteredTables = inArea.filter((t) => filterStatus === 'ALL' || t.status === filterStatus);
  const selectedTable = list.find((t) => t.id === selectedId) || null;

  const run = async (fn) => {
    setBusy(true);
    setActionError('');
    try {
      await fn();
      await reload();
    } catch (e) {
      setActionError(e?.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const getStatusBadge = (status) =>
    status === 'OCCUPIED' ? (
      <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 font-bold text-[10px]">Occupied</span>
    ) : (
      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">Available</span>
    );

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20">
              {activeBranch?.name || 'No branch selected'}
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-[11px] text-slate-400">Live Dine-In Floor Engine</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">Dining Hall Floor Plan & Live Tables</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor real-time table occupancy and seat guests, then take orders for each table.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={reload}
            className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => navigate('/restaurant/live-orders')}
            className="px-3.5 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-850 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Clock className="w-4 h-4 text-amber-400" />
            <span>Live KOT Kanban</span>
          </button>
        </div>
      </div>

      {loadError && (
        <p role="alert" className="rounded bg-rose-900 p-3 text-xs text-white">
          {loadError}
        </p>
      )}
      {actionError && (
        <p role="alert" className="rounded bg-rose-900 p-3 text-xs text-white">
          {actionError}
        </p>
      )}

      {/* Area Selection & Quick Stats Ribbon */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
            {['ALL', ...areas].map((a) => (
              <button
                key={a}
                onClick={() => setSelectedArea(a)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  selectedArea === a ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-white'
                }`}
              >
                <span>{a === 'ALL' ? 'All Areas' : a}</span>
                <span className="text-[10px] opacity-75 font-normal">
                  ({a === 'ALL' ? list.length : list.filter((t) => t.area === a).length})
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            {[
              { id: 'ALL', label: 'All Tables', count: inArea.length },
              { id: 'OCCUPIED', label: 'Occupied', count: totalOccupied },
              { id: 'FREE', label: 'Free', count: totalFree }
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

        <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 uppercase tracking-wider block">Total Tables</span>
            <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">{inArea.length} Tables</span>
          </div>
          <div className="p-3 bg-teal-500/10 rounded-xl border border-teal-500/20">
            <span className="text-[11px] text-teal-600 dark:text-teal-400 uppercase tracking-wider font-semibold block">Occupied</span>
            <span className="text-xl font-bold text-teal-600 dark:text-teal-300 mt-1 block">{totalOccupied} Tables</span>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 uppercase tracking-wider font-semibold block">Available Free</span>
            <span className="text-xl font-bold text-emerald-600 dark:text-emerald-300 mt-1 block">{totalFree} Tables</span>
          </div>
        </div>
      </div>

      {/* Main Floor Plan Grid & Table Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          {!activeBranch?.id ? (
            <EmptyNotice tone="light" title="No branch selected" message="Create or select a branch to manage its dining tables." />
          ) : filteredTables.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-white dark:bg-slate-900">
              <UtensilsCrossed className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {loading ? 'Loading tables...' : 'No tables configured'}
              </h3>
              {!loading && (
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  Dining tables are created during business setup. None exist for this branch yet.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredTables.map((table) => (
                <div
                  key={table.id}
                  onClick={() => setSelectedId(table.id)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between h-36 ${
                    selectedId === table.id
                      ? 'border-teal-500 bg-teal-950/20 shadow-lg shadow-teal-950/30 ring-2 ring-teal-500/30'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900 dark:text-white font-mono">{table.name}</span>
                      {getStatusBadge(table.status)}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <Users className="w-3.5 h-3.5" />
                      <span>{table.capacity} Seater</span>
                      <span>•</span>
                      <span className="truncate">{table.area}</span>
                    </div>
                  </div>

                  {table.session ? (
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-slate-400 text-[11px]">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{table.minutes}m elapsed</span>
                      </span>
                      <span className="font-mono text-teal-400 font-bold">{table.session.guestCount} guests</span>
                    </div>
                  ) : (
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center py-2 text-xs text-slate-400">
                      Tap to Seat Guests
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected table inspector */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-4">
          {selectedTable ? (
            <>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white font-mono">{selectedTable.name}</h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedTable.area} • {selectedTable.capacity} Pax Capacity
                  </span>
                </div>
                {getStatusBadge(selectedTable.status)}
              </div>

              {selectedTable.session ? (
                <>
                  <div className="space-y-2 text-xs bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between text-slate-500">
                      <span>Guests:</span>
                      <span className="text-slate-900 dark:text-white font-mono">{selectedTable.session.guestCount}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Dining Duration:</span>
                      <span className="text-slate-900 dark:text-white font-mono">{selectedTable.minutes} mins</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <button
                      onClick={() => navigate(`/restaurant/tables/${selectedTable.id}/order`)}
                      className="w-full py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-teal-900/20 transition-all"
                    >
                      <UtensilsCrossed className="w-4 h-4" />
                      <span>Take Order / Add Items</span>
                    </button>

                    <div className="flex gap-2">
                      <select
                        value={transferTo}
                        onChange={(e) => setTransferTo(e.target.value)}
                        className="flex-1 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-2"
                      >
                        <option value="">Transfer to...</option>
                        {list
                          .filter((t) => t.status === 'FREE')
                          .map((t) => (
                            <option key={t.id} value={t.id} className="text-slate-900">
                              {t.name}
                            </option>
                          ))}
                      </select>
                      <button
                        disabled={busy || !transferTo}
                        onClick={() =>
                          run(async () => {
                            await restaurantApi.transferSession(selectedTable.session.id, transferTo);
                            setTransferTo('');
                            setSelectedId(transferTo);
                          })
                        }
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200 font-semibold rounded-xl text-xs flex items-center gap-1"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span>Move</span>
                      </button>
                    </div>

                    <button
                      disabled={busy}
                      onClick={() => run(() => restaurantApi.closeSession(selectedTable.session.id))}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Close Table</span>
                    </button>
                    <p className="text-[11px] text-slate-400">
                      Bill printing and settlement are not available yet; a table with open orders cannot be closed.
                    </p>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">Table is Available</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Assign party of up to {selectedTable.capacity} guests</p>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={guestCount}
                      onChange={(e) => setGuestCount(Math.max(1, Number(e.target.value) || 1))}
                      className="w-16 text-center text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent py-2"
                    />
                    <button
                      disabled={busy}
                      onClick={() => run(() => restaurantApi.openTable(selectedTable.id, guestCount))}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs"
                    >
                      Open Table for Guests
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 text-slate-400 text-xs">Select a table from the floor grid to inspect</div>
          )}
        </aside>
      </div>
    </div>
  );
}
