import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { ChefHat, Clock, CheckCircle2, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useKitchenBoard } from '../hooks/useKitchenBoard';
import EmptyNotice from '../components/EmptyNotice';

const NEXT_STATUS = { NEW: 'ACCEPTED', ACCEPTED: 'PREPARING', PREPARING: 'READY', READY: 'SERVED' };
const ACTION_LABEL = {
  NEW: 'Accept Ticket',
  ACCEPTED: 'Start Preparing',
  PREPARING: 'Bump Ticket (Mark Ready)',
  READY: 'Mark Served'
};

export default function KitchenDisplaySystemPage() {
  const navigate = useNavigate();
  const activeBranch = useMockSessionStore((state) => state.getActiveBranch());
  const { tickets, stations, error, busyId, setStatus } = useKitchenBoard(activeBranch?.id);

  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [selectedStation, setSelectedStation] = useState('ALL');

  // Live Clock updater
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const visibleTickets = tickets.filter((t) => selectedStation === 'ALL' || t.stationId === selectedStation);

  // Metrics
  const activeLoad = visibleTickets.length;
  const overdueCount = visibleTickets.filter((t) => t.elapsed >= 15).length;

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100 flex flex-col font-sans select-none antialiased">
      {/* Top Expediter Control Header */}
      <header className="h-14 bg-[#0d1627] border-b border-[#1e2d4a] px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="p-1.5 rounded-lg bg-[#16233b] hover:bg-[#203152] text-slate-300 flex items-center gap-1.5 text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exit KDS</span>
          </button>

          <div>
            <span className="font-bold text-white text-xs block leading-tight">Kitchen Expediter</span>
            <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider">
              {activeBranch?.name || 'No branch selected'}
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2 pl-3 border-l border-[#1e2d4a] text-xs text-slate-400">
            <span className="text-white font-mono font-bold">{currentTime}</span>
          </div>
        </div>

        {/* Station Filter Tabs */}
        <div className="flex items-center p-0.5 bg-[#070d19] rounded-xl border border-[#1e2d4a] text-xs">
          {[{ id: 'ALL', name: 'All Stations' }, ...stations].map((st) => (
            <button
              key={st.id}
              onClick={() => setSelectedStation(st.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                selectedStation === st.id ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>{st.name}</span>
              <span className="px-1.5 py-0.2 rounded-full bg-black/30 text-[10px] font-mono">
                {tickets.filter((t) => st.id === 'ALL' || t.stationId === st.id).length}
              </span>
            </button>
          ))}
        </div>
      </header>

      {/* KPI Ribbon */}
      <div className="bg-[#0b1220] border-b border-[#1e2d4a] px-4 py-2 grid grid-cols-2 gap-3 shrink-0 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center font-bold">
            <ChefHat className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Active KOT Load</span>
            <span className="text-base font-bold text-white font-mono">{activeLoad} Orders</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-500/20 text-red-400 flex items-center justify-center font-bold">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] text-red-400 uppercase tracking-wider font-semibold block">
              Overdue Alerts (&gt;15m)
            </span>
            <span className="text-base font-bold text-red-400 font-mono">{overdueCount} Tickets</span>
          </div>
        </div>
      </div>

      {/* Main KDS Tickets Grid */}
      <main className="flex-1 p-4 overflow-y-auto">
        {!activeBranch?.id && (
          <EmptyNotice title="No branch selected" message="Create or select a branch to see its kitchen tickets." />
        )}
        {error && (
          <p role="alert" className="mb-4 rounded bg-rose-900 p-3 text-xs">
            {error}
          </p>
        )}
        {activeBranch?.id && !error && visibleTickets.length === 0 && (
          <EmptyNotice title="No active kitchen tickets" message="Tickets appear here when an order is sent to the kitchen." />
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
          {visibleTickets.map((ticket) => {
            const isOverdue = ticket.elapsed >= 15;
            const isMedium = ticket.elapsed >= 6 && ticket.elapsed < 15;

            const headerBg = isOverdue
              ? 'bg-red-950/80 border-red-700/80'
              : isMedium
              ? 'bg-amber-950/60 border-amber-800/80'
              : 'bg-emerald-950/50 border-emerald-800/70';

            const timerColor = isOverdue ? 'text-red-400 animate-pulse' : isMedium ? 'text-amber-300' : 'text-emerald-300';

            return (
              <div
                key={ticket.id}
                className="bg-[#0f1b2f] border border-[#203152] rounded-2xl overflow-hidden shadow-xl flex flex-col justify-between"
              >
                <div>
                  {/* Ticket Header */}
                  <div className={`p-3 border-b flex items-center justify-between ${headerBg}`}>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-white font-mono">{ticket.label}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-black/40 text-slate-200">
                          {ticket.station}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-black/40 text-teal-300">
                          {ticket.status}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white mt-0.5">{ticket.table}</div>
                    </div>

                    <div className="text-right">
                      <div className={`text-base font-extrabold font-mono flex items-center gap-1 ${timerColor}`}>
                        <Clock className="w-4 h-4" />
                        <span>{ticket.elapsed}m</span>
                      </div>
                      {isOverdue && (
                        <span className="text-[9px] uppercase font-extrabold text-red-400 tracking-wider">OVERDUE</span>
                      )}
                    </div>
                  </div>

                  {/* KOT Items */}
                  <div className="p-3 space-y-2">
                    {ticket.lines.map((line) => (
                      <div key={line.id} className="p-2.5 rounded-xl border bg-[#15233c] border-[#25395c] text-white">
                        <div className="text-sm font-bold leading-tight">
                          {line.qty} × {line.name}
                        </div>
                        {line.note && <p className="text-[11px] text-amber-300 font-medium mt-0.5">Note: {line.note}</p>}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Advance Ticket Footer Button */}
                {NEXT_STATUS[ticket.status] && (
                  <div className="p-3 pt-0">
                    <button
                      onClick={() => setStatus(ticket.id, NEXT_STATUS[ticket.status])}
                      disabled={busyId === ticket.id}
                      className="w-full py-3 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 active:scale-[0.99] text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-teal-950/60 transition-all uppercase tracking-wider"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{ACTION_LABEL[ticket.status]}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
