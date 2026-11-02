import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { CheckCircle2, ChefHat, ArrowRight, Check } from 'lucide-react';
import { useKitchenBoard } from '../hooks/useKitchenBoard';
import EmptyNotice from '../components/EmptyNotice';

export default function LiveOrdersKanbanPage() {
  const navigate = useNavigate();
  const activeBranch = useMockSessionStore((state) => state.getActiveBranch());
  const { tickets, error, busyId, setStatus } = useKitchenBoard(activeBranch?.id);

  const newOrders = tickets.filter((o) => o.status === 'NEW');
  const preparingOrders = tickets.filter((o) => o.status === 'ACCEPTED' || o.status === 'PREPARING');
  const readyOrders = tickets.filter((o) => o.status === 'READY');

  const renderCard = (order, border, ageLabel, actionLabel, actionClass, nextStatus, ActionIcon) => (
    <div key={order.id} className={`bg-white dark:bg-slate-950 border ${border} rounded-xl p-3 space-y-2 text-xs shadow-sm`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-1.5">
          <ChefHat className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-bold text-white">{order.table}</span>
        </div>
        <span className="text-[10px] text-amber-400 font-mono font-bold">
          {order.elapsed}m {ageLabel}
        </span>
      </div>

      <div className="text-[11px] text-slate-400">
        {order.label} • {order.station}
      </div>

      <div className="space-y-1 py-1 border-t border-slate-900 text-[11px]">
        {order.lines.map((it) => (
          <div key={it.id} className="flex justify-between text-slate-300">
            <span>
              {it.qty} × {it.name}
            </span>
            {it.note && <span className="text-[10px] text-amber-400 font-medium">({it.note})</span>}
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-slate-900 flex items-center justify-between">
        <span className="text-[10px] text-slate-500 font-mono">{order.status}</span>
        <button
          onClick={() => setStatus(order.id, nextStatus)}
          disabled={busyId === order.id}
          className={`px-2.5 py-1 disabled:opacity-50 font-bold rounded-lg text-[11px] flex items-center gap-1 ${actionClass}`}
        >
          <span>{actionLabel}</span>
          <ActionIcon className="w-3 h-3" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-4">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20">
              Kitchen Orders Stream
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-[11px] text-slate-400">Live Sync (5s polling)</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">Live Orders Kanban Board</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Kitchen tickets for {activeBranch?.name || 'the active branch'}, moving from incoming to ready.
          </p>
        </div>

        <button
          onClick={() => navigate('/restaurant/kds')}
          className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
        >
          <ChefHat className="w-4 h-4" />
          <span>Fullscreen KDS</span>
        </button>
      </div>

      {!activeBranch?.id && (
        <EmptyNotice tone="light" title="No branch selected" message="Create or select a branch to see its kitchen tickets." />
      )}
      {error && (
        <p role="alert" className="rounded bg-rose-900 p-3 text-xs text-white">
          {error}
        </p>
      )}

      {/* 3-Column Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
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
            {newOrders.map((o) =>
              renderCard(o, 'border-amber-900/40', 'ago', 'Accept', 'bg-teal-600 hover:bg-teal-500 text-white', 'ACCEPTED', ArrowRight)
            )}
          </div>
        </div>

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
            {preparingOrders.map((o) =>
              o.status === 'ACCEPTED'
                ? renderCard(o, 'border-slate-800', 'ago', 'Start Preparing', 'bg-amber-600 hover:bg-amber-500 text-black', 'PREPARING', ArrowRight)
                : renderCard(o, 'border-slate-800', 'prep', 'Mark Ready', 'bg-amber-600 hover:bg-amber-500 text-black', 'READY', Check)
            )}
          </div>
        </div>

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
            {readyOrders.map((o) =>
              renderCard(o, 'border-blue-900/40', 'waiting', 'Mark Served', 'bg-emerald-600 hover:bg-emerald-500 text-white', 'SERVED', CheckCircle2)
            )}
          </div>
        </div>
      </div>

      {activeBranch?.id && !error && tickets.length === 0 && (
        <EmptyNotice tone="light" title="No active kitchen tickets" message="Tickets appear here when a table order is sent to the kitchen." />
      )}
    </div>
  );
}
