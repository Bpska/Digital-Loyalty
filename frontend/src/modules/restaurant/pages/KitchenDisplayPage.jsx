import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  ChefHat,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  VolumeX,
  RotateCcw,
  Maximize2,
  Minimize2,
  Flame,
  Check,
  Timer,
  BellRing,
  ArrowLeft
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';

const INITIAL_KDS_TICKETS = [
  {
    id: 'KOT-1038',
    table: 'Table T-02',
    channel: 'Ground AC',
    server: 'Priya S.',
    timeElapsed: 18, // Overdue (>15m)
    status: 'COOKING',
    lines: [
      { id: '1', name: 'Dal Makhani Heritage Dum', qty: 1, note: 'Extra buttery', done: true },
      { id: '2', name: 'Jeera Basmati Rice', qty: 1, note: null, done: false }
    ]
  },
  {
    id: 'KOT-1039',
    table: 'Room 204',
    channel: 'Room Service',
    server: 'Sunil M.',
    timeElapsed: 16, // Overdue (>15m)
    status: 'COOKING',
    lines: [
      { id: '3', name: 'Club Grilled Sandwich', qty: 1, note: 'No mustard', done: false },
      { id: '4', name: 'Cold Coffee with Ice Cream', qty: 2, note: null, done: true }
    ]
  },
  {
    id: 'KOT-1040',
    table: 'Table T-09',
    channel: 'Table QR',
    server: 'Self QR',
    timeElapsed: 8, // Medium / Amber
    status: 'COOKING',
    lines: [
      { id: '5', name: 'Paneer Butter Masala', qty: 1, note: 'Less spicy / Jain style', done: false },
      { id: '6', name: 'Butter Tandoori Naan', qty: 4, note: 'Crisp hot', done: false }
    ]
  },
  {
    id: 'KOT-1041',
    table: 'Swiggy #9142',
    channel: 'Aggregator Relay',
    server: 'Rider Pickup',
    timeElapsed: 6, // Amber
    status: 'COOKING',
    lines: [
      { id: '7', name: 'Special North Indian Thali', qty: 2, note: null, done: false },
      { id: '8', name: 'Gulab Jamun (2 pcs)', qty: 1, note: null, done: false }
    ]
  },
  {
    id: 'KOT-1042',
    table: 'Table T-04',
    channel: 'Ground AC',
    server: 'Rajesh M.',
    timeElapsed: 3, // Green (<5m)
    status: 'COOKING',
    lines: [
      { id: '9', name: 'Crispy Veg Spring Rolls', qty: 1, note: null, done: false },
      { id: '10', name: 'Masala Chai Kulhad', qty: 2, note: null, done: false }
    ]
  },
  {
    id: 'KOT-1043',
    table: 'Table T-08',
    channel: 'Ground AC',
    server: 'Rajesh M.',
    timeElapsed: 2, // Green
    status: 'COOKING',
    lines: [
      { id: '11', name: 'Family Combo Platter', qty: 1, note: 'Separate chutneys', done: false }
    ]
  }
];

import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

export default function KitchenDisplaySystemPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [selectedStation, setSelectedStation] = useState('HOT_KITCHEN');
  const [tickets, setTickets] = useState([]);
  const [chimeEnabled, setChimeEnabled] = useState(true);
  const [recalledTicket, setRecalledTicket] = useState(null);

  useEffect(() => {
    async function loadTickets() {
      try {
        const res = await restaurantApi.getKitchenTickets();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list && list.length > 0) {
          setTickets(list);
        }
      } catch (e) {
        console.warn('Failed to load kitchen tickets:', e);
      }
    }
    loadTickets();
  }, [selectedStation]);

  // Live Clock updater
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'r' || e.key === 'R') {
        if (recalledTicket) {
          setTickets((prev) => [recalledTicket, ...prev]);
          setRecalledTicket(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [recalledTicket]);

  const toggleLineDone = (ticketId, lineId) => {
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id === ticketId) {
          const updatedLines = t.lines.map((l) =>
            l.id === lineId ? { ...l, done: !l.done } : l
          );
          return { ...t, lines: updatedLines };
        }
        return t;
      })
    );
  };

  const bumpTicket = (ticketId) => {
    const bumped = tickets.find((t) => t.id === ticketId);
    if (bumped) setRecalledTicket(bumped);
    setTickets((prev) => prev.filter((t) => t.id !== ticketId));
  };

  // Metrics
  const activeLoad = tickets.length;
  const overdueCount = tickets.filter((t) => t.timeElapsed >= 15).length;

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

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-600 text-white font-bold flex items-center justify-center text-xs">
              K
            </div>
            <div>
              <span className="font-bold text-white text-xs block leading-tight">
                KLYRO Kitchen Expediter
              </span>
              <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider">
                HOT KITCHEN STATION
              </span>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-2 pl-3 border-l border-[#1e2d4a] text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 font-mono font-semibold">Online · 8ms</span>
            <span>•</span>
            <span className="text-white font-mono font-bold">{currentTime}</span>
          </div>
        </div>

        {/* Station Filter Tabs */}
        <div className="flex items-center p-0.5 bg-[#070d19] rounded-xl border border-[#1e2d4a] text-xs">
          {[
            { id: 'HOT_KITCHEN', label: 'Hot Kitchen', badge: activeLoad },
            { id: 'BAR', label: 'Beverage Bar', badge: 2 },
            { id: 'BAKERY', label: 'Bakery & Dessert', badge: 1 }
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setSelectedStation(st.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                selectedStation === st.id
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>{st.label}</span>
              <span className="px-1.5 py-0.2 rounded-full bg-black/30 text-[10px] font-mono">
                {st.badge}
              </span>
            </button>
          ))}
        </div>

        {/* Quick Utilities */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setChimeEnabled(!chimeEnabled)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              chimeEnabled ? 'bg-[#16233b] text-teal-300' : 'bg-[#16233b] text-slate-400'
            }`}
          >
            {chimeEnabled ? <Volume2 className="w-4 h-4 text-teal-400" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden md:inline">Chime</span>
          </button>

          {recalledTicket && (
            <button
              onClick={() => {
                setTickets([recalledTicket, ...tickets]);
                setRecalledTicket(null);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Recall [R]</span>
            </button>
          )}
        </div>
      </header>

      {/* KPI Ribbon */}
      <div className="bg-[#0b1220] border-b border-[#1e2d4a] px-4 py-2 grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0 text-xs">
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
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold">
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Avg Prep Time</span>
            <span className="text-base font-bold text-blue-300 font-mono">12.4 min</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-500/20 text-red-400 flex items-center justify-center font-bold">
            <AlertTriangle className="w-4 h-4 animate-bounce" />
          </div>
          <div>
            <span className="text-[10px] text-red-400 uppercase tracking-wider font-semibold block">
              Overdue Alerts (&gt;15m)
            </span>
            <span className="text-base font-bold text-red-400 font-mono">{overdueCount} Tickets</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Today's Output</span>
            <span className="text-base font-bold text-emerald-300 font-mono">38 KOTs Served</span>
          </div>
        </div>
      </div>

      {/* Main KDS Tickets Grid */}
      <main className="flex-1 p-4 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
          {tickets.map((ticket) => {
            const isOverdue = ticket.timeElapsed >= 15;
            const isMedium = ticket.timeElapsed >= 6 && ticket.timeElapsed < 15;
            const isFresh = ticket.timeElapsed < 6;

            const headerBg = isOverdue
              ? 'bg-red-950/80 border-red-700/80'
              : isMedium
              ? 'bg-amber-950/60 border-amber-800/80'
              : 'bg-emerald-950/50 border-emerald-800/70';

            const timerColor = isOverdue
              ? 'text-red-400 animate-pulse'
              : isMedium
              ? 'text-amber-300'
              : 'text-emerald-300';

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
                        <span className="text-sm font-extrabold text-white font-mono">
                          {ticket.id}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-black/40 text-slate-200">
                          {ticket.channel}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white mt-0.5">
                        {ticket.table} • <span className="text-slate-300 font-normal">{ticket.server}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className={`text-base font-extrabold font-mono flex items-center gap-1 ${timerColor}`}>
                        <Clock className="w-4 h-4" />
                        <span>{ticket.timeElapsed}:00</span>
                      </div>
                      {isOverdue && (
                        <span className="text-[9px] uppercase font-extrabold text-red-400 tracking-wider">
                          OVERDUE
                        </span>
                      )}
                    </div>
                  </div>

                  {/* KOT Items Checklist */}
                  <div className="p-3 space-y-2">
                    {ticket.lines.map((line) => (
                      <div
                        key={line.id}
                        onClick={() => toggleLineDone(ticket.id, line.id)}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-start justify-between ${
                          line.done
                            ? 'bg-[#09111e]/60 border-[#1a273e] opacity-40 line-through text-slate-400'
                            : 'bg-[#15233c] border-[#25395c] text-white hover:border-teal-500/60'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className={`w-5 h-5 rounded flex items-center justify-center shrink-0 mt-0.5 border text-xs font-bold ${
                              line.done
                                ? 'bg-teal-600 border-teal-500 text-white'
                                : 'border-slate-600 bg-[#070d19]'
                            }`}
                          >
                            {line.done && <Check className="w-3.5 h-3.5" />}
                          </div>
                          <div>
                            <div className="text-sm font-bold leading-tight">
                              {line.qty} × {line.name}
                            </div>
                            {line.note && (
                              <p className="text-[11px] text-amber-300 font-medium mt-0.5">
                                Note: {line.note}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bump Ticket Footer Button */}
                <div className="p-3 pt-0">
                  <button
                    onClick={() => bumpTicket(ticket.id)}
                    className="w-full py-3 bg-teal-600 hover:bg-teal-500 active:scale-[0.99] text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-teal-950/60 transition-all uppercase tracking-wider"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Bump Ticket (Mark Ready)</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
