import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Volume2,
  VolumeX,
  QrCode,
  Store,
  Bike,
  Hotel,
  ChefHat,
  ArrowRight,
  Maximize2,
  X,
  BellRing,
  Check
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';

const INITIAL_ORDERS = [
  {
    id: 'ORD-2894',
    source: 'table-qr',
    table: 'Table T-09',
    guest: 'Walk-in QR',
    items: [{ name: 'Paneer Butter Masala', qty: 1, note: 'Less Spicy' }, { name: 'Butter Naan', qty: 3 }],
    total: 410,
    elapsed: 1,
    status: 'NEW'
  },
  {
    id: 'ORD-2893',
    source: 'swiggy',
    table: 'Swiggy #9142',
    guest: 'Rider: Rohit (Arriving 8m)',
    items: [{ name: 'Special North Indian Thali', qty: 2 }, { name: 'Gulab Jamun (2 pcs)', qty: 1 }],
    total: 720,
    elapsed: 4,
    status: 'NEW'
  },
  {
    id: 'ORD-2891',
    source: 'table',
    table: 'Table T-04',
    guest: 'Capt. Rajesh M.',
    items: [{ name: 'Paneer Tikka Angara', qty: 1 }, { name: 'Dal Makhani Dum', qty: 1 }, { name: 'Jeera Rice', qty: 1 }],
    total: 620,
    elapsed: 12,
    status: 'PREPARING'
  },
  {
    id: 'ORD-2890',
    source: 'counter',
    table: 'Counter Sale #01',
    guest: 'Cashier Amit',
    items: [{ name: 'Masala Chai', qty: 2 }, { name: 'Bun Maska', qty: 1 }],
    total: 125,
    elapsed: 7,
    status: 'PREPARING'
  },
  {
    id: 'ORD-2889',
    source: 'room',
    table: 'Room 204',
    guest: 'Sunil Verma (Hotel Folio)',
    items: [{ name: 'Club Sandwich', qty: 1 }, { name: 'Cold Coffee with Ice Cream', qty: 2 }],
    total: 395,
    elapsed: 16,
    status: 'READY'
  },
  {
    id: 'ORD-2887',
    source: 'table',
    table: 'Table T-08',
    guest: 'Capt. Rajesh M.',
    items: [{ name: 'Family Combo Platter', qty: 1 }, { name: 'Lassi', qty: 4 }],
    total: 1450,
    elapsed: 32,
    status: 'SERVED'
  }
];

import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

export default function LiveOrdersKanbanPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [orders, setOrders] = useState([]);
  const [selectedSource, setSelectedSource] = useState('ALL');
  const [audioChimeOn, setAudioChimeOn] = useState(true);
  const [showAudioBanner, setShowAudioBanner] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      try {
        const res = await restaurantApi.getKitchenTickets();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list && list.length > 0) {
          const mapped = list.map((t) => ({
            id: t.id,
            source: 'table',
            table: t.tableNumber ? `Table ${t.tableNumber}` : (t.documentNumber || 'Order'),
            guest: t.serverName || 'Guest',
            items: (t.lines || []).map((l) => ({ name: l.itemName || l.name, qty: l.quantity || 1 })),
            total: Number(t.total || 0),
            elapsed: 5,
            status: t.status === 'READY' ? 'READY' : t.status === 'SERVED' ? 'SERVED' : t.status === 'IN_PROGRESS' ? 'PREPARING' : 'NEW'
          }));
          setOrders(mapped);
        }
      } catch (err) {
        console.warn('Could not load live orders:', err);
      }
    }
    loadOrders();
  }, []);

  // Status transitions
  const advanceOrderStatus = (orderId) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const nextStatus =
            o.status === 'NEW'
              ? 'PREPARING'
              : o.status === 'PREPARING'
              ? 'READY'
              : 'SERVED';
          return { ...o, status: nextStatus };
        }
        return o;
      })
    );
  };

  const getSourceIcon = (source) => {
    switch (source) {
      case 'table-qr':
        return <QrCode className="w-3.5 h-3.5 text-teal-400" />;
      case 'swiggy':
        return <Bike className="w-3.5 h-3.5 text-orange-400" />;
      case 'counter':
        return <Store className="w-3.5 h-3.5 text-teal-400" />;
      case 'room':
        return <Hotel className="w-3.5 h-3.5 text-blue-400" />;
      default:
        return <ChefHat className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (selectedSource === 'ALL') return true;
    return o.source === selectedSource;
  });

  const newOrders = filteredOrders.filter((o) => o.status === 'NEW');
  const preparingOrders = filteredOrders.filter((o) => o.status === 'PREPARING');
  const readyOrders = filteredOrders.filter((o) => o.status === 'READY');
  const servedOrders = filteredOrders.filter((o) => o.status === 'SERVED');

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-4">
      {/* Audio Chime Notification Toast for Table QR */}
      {showAudioBanner && (
        <div className="p-3.5 rounded-xl bg-slate-900 border border-teal-500/30 shadow-xl flex items-center justify-between text-xs animate-in slide-in-from-top">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-teal-500/20 text-teal-300 flex items-center justify-center animate-pulse">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white">New Table QR Order Alert</span>
                <span className="px-1.5 py-0.2 rounded bg-teal-500/20 text-teal-300 text-[10px] font-mono">1m ago</span>
              </div>
              <p className="text-slate-400 mt-0.5">
                #ORD-2894 • Table T-09 punched 2 items (₹410.00). Awaiting kitchen acceptance.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => advanceOrderStatus('ORD-2894')}
              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-lg"
            >
              Accept & Fire KOT
            </button>
            <button
              onClick={() => setShowAudioBanner(false)}
              className="p-1.5 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20">
              Kitchen Orders Stream
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-[11px] text-slate-400">Live Sync (3s polling)</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">
            Live Orders Kanban Board
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time multi-channel orders stream across Table QR, Dine-in captains, Swiggy, and Room Folios.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setAudioChimeOn(!audioChimeOn)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              audioChimeOn
                ? 'bg-slate-800 text-teal-300 border border-teal-500/30'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {audioChimeOn ? <Volume2 className="w-4 h-4 text-teal-400" /> : <VolumeX className="w-4 h-4" />}
            <span>Chime {audioChimeOn ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={() => navigate('/restaurant/kds')}
            className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
          >
            <ChefHat className="w-4 h-4" />
            <span>Fullscreen KDS</span>
          </button>
        </div>
      </div>

      {/* Channel Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {[
          { id: 'ALL', label: 'All Sources', count: orders.length },
          { id: 'table-qr', label: 'Table QR', count: orders.filter((o) => o.source === 'table-qr').length },
          { id: 'table', label: 'Dine-In Captains', count: orders.filter((o) => o.source === 'table').length },
          { id: 'swiggy', label: 'Swiggy / Zomato', count: orders.filter((o) => o.source === 'swiggy').length },
          { id: 'room', label: 'Room Service', count: orders.filter((o) => o.source === 'room').length }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedSource(tab.id)}
            className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all ${
              selectedSource === tab.id
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-white border border-slate-200 dark:border-slate-800'
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* 4-Column Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {/* ================= COLUMN 1: NEW / UNCONFIRMED ================= */}
        <div className="bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-col gap-3 min-h-[500px]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
            <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <span>Incoming / Unconfirmed</span>
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-bold font-mono">
              {newOrders.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {newOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white dark:bg-slate-950 border border-amber-900/40 rounded-xl p-3 space-y-2 text-xs shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-1.5">
                    {getSourceIcon(order.source)}
                    <span className="font-bold text-white">{order.table}</span>
                  </div>
                  <span className="text-[10px] text-amber-400 font-mono font-bold">{order.elapsed}m ago</span>
                </div>

                <div className="text-[11px] text-slate-400">{order.guest}</div>

                <div className="space-y-1 py-1 border-t border-slate-900 text-[11px]">
                  {order.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-slate-300">
                      <span>{it.qty} × {it.name}</span>
                      {it.note && <span className="text-[10px] text-amber-400 font-medium">({it.note})</span>}
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-900 flex items-center justify-between">
                  <span className="font-mono font-bold text-white">₹{order.total}.00</span>
                  <button
                    onClick={() => advanceOrderStatus(order.id)}
                    className="px-2.5 py-1 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-lg text-[11px] flex items-center gap-1"
                  >
                    <span>Accept & Fire</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ================= COLUMN 2: IN KITCHEN / PREPPING ================= */}
        <div className="bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-col gap-3 min-h-[500px]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
            <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              <span>Cooking in Kitchen</span>
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-teal-500/20 text-teal-400 font-bold font-mono">
              {preparingOrders.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {preparingOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white dark:bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2 text-xs shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-1.5">
                    {getSourceIcon(order.source)}
                    <span className="font-bold text-white">{order.table}</span>
                  </div>
                  <span className="text-[10px] text-teal-300 font-mono font-bold">{order.elapsed}m prep</span>
                </div>

                <div className="text-[11px] text-slate-400">{order.guest}</div>

                <div className="space-y-1 py-1 border-t border-slate-900 text-[11px]">
                  {order.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-slate-300">
                      <span>{it.qty} × {it.name}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-900 flex items-center justify-between">
                  <span className="font-mono font-bold text-white">₹{order.total}.00</span>
                  <button
                    onClick={() => advanceOrderStatus(order.id)}
                    className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-black font-bold rounded-lg text-[11px] flex items-center gap-1"
                  >
                    <span>Mark Ready</span>
                    <Check className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ================= COLUMN 3: READY FOR PICKUP ================= */}
        <div className="bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-col gap-3 min-h-[500px]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
            <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-400" />
              <span>Ready for Pickup / Runner</span>
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-bold font-mono">
              {readyOrders.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {readyOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white dark:bg-slate-950 border border-blue-900/40 rounded-xl p-3 space-y-2 text-xs shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-1.5">
                    {getSourceIcon(order.source)}
                    <span className="font-bold text-white">{order.table}</span>
                  </div>
                  <span className="text-[10px] text-blue-300 font-mono font-bold">Bell Rung</span>
                </div>

                <div className="text-[11px] text-slate-400">{order.guest}</div>

                <div className="space-y-1 py-1 border-t border-slate-900 text-[11px]">
                  {order.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-slate-300">
                      <span>{it.qty} × {it.name}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-900 flex items-center justify-between">
                  <span className="font-mono font-bold text-white">₹{order.total}.00</span>
                  <button
                    onClick={() => advanceOrderStatus(order.id)}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[11px] flex items-center gap-1"
                  >
                    <span>Dispatch / Served</span>
                    <CheckCircle2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ================= COLUMN 4: SERVED / COMPLETED ================= */}
        <div className="bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-col gap-3 min-h-[500px]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
            <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Served / Settled</span>
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold font-mono">
              {servedOrders.length}
            </span>
          </div>

          <div className="space-y-2.5 opacity-75">
            {servedOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white dark:bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between">
                  <span className="font-bold text-slate-300">{order.table}</span>
                  <span className="text-[10px] text-emerald-400 font-bold">Completed</span>
                </div>

                <div className="text-[11px] text-slate-500">{order.guest}</div>
                <div className="flex justify-between text-slate-400 text-[11px]">
                  <span>Total Bill:</span>
                  <span className="font-mono font-bold text-white">₹{order.total}.00</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
