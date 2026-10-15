import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Rocket,
  CheckCircle2,
  Clock,
  Printer,
  Boxes,
  Award,
  CreditCard,
  Building2,
  Users,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Sparkles,
  HelpCircle,
  Check
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';

const INITIAL_TASKS = [
  {
    id: 't1',
    title: 'Business Profile & GSTIN Verification',
    category: 'compliance',
    status: 'completed',
    estimate: '2 mins',
    description: 'GSTIN 29AABCK1234F1Z5 verified with Karnataka Tax Office. Auto-e-invoicing rule 48(4) active.',
    actionLabel: 'View Details',
    link: '/settings/modules',
    icon: Building2
  },
  {
    id: 't2',
    title: 'Add Initial Inventory Catalog & Menu',
    category: 'catalog',
    status: 'in-progress',
    estimate: '4 mins',
    description: 'Seed or import your product items, HSN/SAC codes, base prices, and GST tax brackets.',
    actionLabel: 'Add Items (F7)',
    link: '/inventory/items',
    icon: Boxes
  },
  {
    id: 't3',
    title: 'Pair 80mm Thermal Receipt Printer & KOT',
    category: 'hardware',
    status: 'pending',
    estimate: '3 mins',
    description: 'Connect LAN / USB / Bluetooth thermal printers for instant sub-second kitchen ticket printing.',
    actionLabel: 'Pair Printer',
    link: '/settings/printers',
    icon: Printer
  },
  {
    id: 't4',
    title: 'Configure WhatsApp Loyalty Points Engine',
    category: 'loyalty',
    status: 'pending',
    estimate: '3 mins',
    description: 'Set points accrual rule (e.g. ₹100 spend = 10 pts) and enable automated digital bills on WhatsApp.',
    actionLabel: 'Setup Loyalty',
    link: '/loyalty/settings',
    icon: Award
  },
  {
    id: 't5',
    title: 'Punch First Test Bill with F2 Blitz Terminal',
    category: 'billing',
    status: 'pending',
    estimate: '2 mins',
    description: 'Experience sub-second barcode barcode scanning, split cash/UPI tenders, and invoice generation.',
    actionLabel: 'Open POS (F2)',
    link: '/pos/terminal',
    icon: CreditCard
  },
  {
    id: 't6',
    title: 'Setup Staff Roles & Cashier PINs',
    category: 'staff',
    status: 'pending',
    estimate: '3 mins',
    description: 'Assign 4-digit terminal unlock PINs and role capabilities for Managers, Cashiers and Waiters.',
    actionLabel: 'Configure Staff',
    link: '/settings/staff',
    icon: Users
  }
];

export default function GettingStartedChecklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'completed'

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const progressPct = Math.round((completedCount / tasks.length) * 100);

  const toggleTaskStatus = (id) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const nextStatus = t.status === 'completed' ? 'pending' : 'completed';
          return { ...t, status: nextStatus };
        }
        return t;
      })
    );
  };

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'all') return true;
    if (filter === 'completed') return t.status === 'completed';
    if (filter === 'pending') return t.status !== 'completed';
    return true;
  });

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 font-sans text-slate-800 pb-12 animate-in fade-in duration-200">
      {/* Hero Welcome & Launch Readiness Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 right-36 w-64 h-64 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold mb-3">
              <Rocket className="w-3.5 h-3.5 text-amber-600" />
              <span>Workspace Initialization Mode</span>
            </div>

            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight leading-snug">
              Welcome to KLYRO Business! Let&apos;s get your store ready to roll.
            </h1>
            <p className="text-xs md:text-sm text-slate-500 mt-2 leading-relaxed">
              Complete these essential setup milestones to start billing, accept hotel bookings, route kitchen display tickets, and issue customer loyalty points.
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-4 pt-1">
              <button
                onClick={() => navigate('/pos/terminal')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-700/20 transition-all"
              >
                <CreditCard className="w-4 h-4" />
                <span>Skip checklist & Go straight to POS</span>
                <KeyHint combo="F2" />
              </button>

              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Clock className="w-3.5 h-3.5 text-teal-600" />
                <span>~8 mins remaining to complete launch</span>
              </div>
            </div>
          </div>

          {/* Progress Summary Card */}
          <div className="w-full lg:w-80 rounded-2xl bg-slate-50 border border-slate-200 p-5 shrink-0 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">Setup Progress</span>
              <span className="font-mono font-bold text-teal-700">
                {completedCount} of {tasks.length} ({progressPct}%)
              </span>
            </div>

            {/* Custom progress bar */}
            <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-teal-600 rounded-full transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
              <div className="p-2 rounded-xl bg-white border border-slate-100">
                <span className="block font-black text-base text-teal-700">{completedCount}</span>
                <span className="text-[10px] text-slate-400 font-medium">Done</span>
              </div>
              <div className="p-2 rounded-xl bg-white border border-slate-100">
                <span className="block font-black text-base text-amber-600">
                  {tasks.filter((t) => t.status === 'in-progress').length}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">Active</span>
              </div>
              <div className="p-2 rounded-xl bg-white border border-slate-100">
                <span className="block font-black text-base text-slate-500">
                  {tasks.filter((t) => t.status === 'pending').length}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">Pending</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Checklist Filter Tabs */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
          {[
            { id: 'all', label: `All Tasks (${tasks.length})` },
            { id: 'pending', label: `Pending (${tasks.length - completedCount})` },
            { id: 'completed', label: `Completed (${completedCount})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link
          to="/dashboard"
          className="text-xs font-semibold text-teal-700 hover:underline flex items-center gap-1"
        >
          <span>Jump to Main Dashboard</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Task Item Cards */}
      <div className="space-y-3">
        {filteredTasks.map((t) => {
          const Icon = t.icon;
          const isDone = t.status === 'completed';
          const isInProgress = t.status === 'in-progress';

          return (
            <div
              key={t.id}
              className={`p-5 rounded-2xl bg-white border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                isDone
                  ? 'border-slate-200/80 bg-slate-50/50 opacity-90'
                  : isInProgress
                  ? 'border-teal-500/50 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <button
                  onClick={() => toggleTaskStatus(t.id)}
                  className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center border transition-all shrink-0 ${
                    isDone
                      ? 'bg-teal-600 border-teal-600 text-white shadow-xs'
                      : 'border-slate-300 bg-white hover:border-teal-500'
                  }`}
                  title={isDone ? 'Mark as incomplete' : 'Mark as done'}
                >
                  {isDone && <Check className="w-4 h-4 stroke-[2.5]" />}
                </button>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3
                      className={`text-sm font-bold truncate ${
                        isDone ? 'line-through text-slate-500' : 'text-slate-900'
                      }`}
                    >
                      {t.title}
                    </h3>

                    {isDone ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        Completed ✓
                      </span>
                    ) : isInProgress ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                        In Progress
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-mono">
                        {t.estimate}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {t.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                  onClick={() => navigate(t.link)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    isDone
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                      : 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs'
                  }`}
                >
                  <span>{t.actionLabel}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
