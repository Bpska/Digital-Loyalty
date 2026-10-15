import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  CreditCard,
  ChefHat,
  Boxes,
  Hotel,
  Award,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Layers,
  Zap,
  ShieldCheck,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight
} from 'lucide-react';

const MODULE_NODES = [
  {
    id: 'billing',
    title: 'Fast POS & Billing Core',
    icon: CreditCard,
    color: 'teal',
    tag: 'F2 Blitz Terminal',
    description: 'Generates GST-compliant thermal bills in under 800ms. Supports multi-tender split (Cash + UPI + Card) and automatic offline queuing.',
    link: '/pos/terminal',
    integrations: ['Auto-deducts stock from Inventory', 'Posts Dine-In KOT to Kitchen KDS', 'Accrues points in Loyalty Wallet']
  },
  {
    id: 'kds',
    title: 'Kitchen Display (KDS) & F&B',
    icon: ChefHat,
    color: 'amber',
    tag: 'Real-time Station Display',
    description: 'Routes kitchen order tickets (KOT) directly from waiter captain apps and POS terminals with color-coded preparation timers and audio buzzers.',
    link: '/restaurant/kds',
    integrations: ['Synced with Table Floor Plan', 'Sends prep completion alerts', 'Item-wise food wastage tracking']
  },
  {
    id: 'inventory',
    title: 'Inventory & Batch Ledger',
    icon: Boxes,
    color: 'blue',
    tag: 'Automated Stock Engine',
    description: 'Maintains live on-hand quantities across all branches. Tracks batch numbers, drug licenses, expiry countdowns, and purchase order GRNs.',
    link: '/inventory/items',
    integrations: ['Instant depletion on bill print', '30/60/90 days near-expiry alerts', 'Direct supplier PO reconciliation']
  },
  {
    id: 'hotel',
    title: 'Hotel PMS & Room Folios',
    icon: Hotel,
    color: 'purple',
    tag: 'Tape Chart Grid',
    description: '24-hour guest lifecycle engine with 45-second digital Aadhaar check-in, dynamic seasonal tariffs, housekeeping boards, and split folio settlements.',
    link: '/hotel/front-desk',
    integrations: ['Room service charged to room folio', 'OTA channel manager sync', 'GST compliant hotel tax slabs (12%/18%)']
  },
  {
    id: 'loyalty',
    title: 'WhatsApp CRM & Loyalty Engine',
    icon: Award,
    color: 'rose',
    tag: 'Automated Retention Bot',
    description: 'Delivers digital bill receipts directly on WhatsApp. Awards tier-based loyalty points and automates festive coupons that bring customers back.',
    link: '/loyalty/settings',
    integrations: ['Zero-friction OTP customer lookup', 'Instant redeem at counter POS', 'Suspicious repeat check-in fraud engine']
  }
];

export default function OverviewFlowPage() {
  const navigate = useNavigate();
  const [selectedNode, setSelectedNode] = useState(MODULE_NODES[0]);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 font-sans text-slate-800 pb-12 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-teal-700 text-xs font-bold uppercase tracking-wider">
              <Layers className="w-4 h-4" />
              <span>Unified System Architecture</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
              KLYRO Multi-Vertical Operating Flow
            </h1>
            <p className="text-xs md:text-sm text-slate-500 max-w-2xl">
              See how POS, Kitchen KDS, Inventory, Hotel PMS, and WhatsApp Loyalty interlock seamlessly in a single operational pipeline.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/onboarding/getting-started')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm transition-all"
            >
              <span>Setup Checklist</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive System Flow Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Interactive Nodes (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
            Connected Operating Nodes
          </div>

          {MODULE_NODES.map((node) => {
            const Icon = node.icon;
            const isSelected = selectedNode.id === node.id;

            return (
              <div
                key={node.id}
                onClick={() => setSelectedNode(node)}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                  isSelected
                    ? 'border-teal-600 bg-white shadow-md'
                    : 'border-slate-200 bg-white/70 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-2.5 rounded-xl shrink-0 ${
                      isSelected ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="truncate">
                    <div className="font-bold text-xs text-slate-900 truncate">
                      {node.title}
                    </div>
                    <div className="text-[10px] text-teal-700 font-semibold font-mono truncate">
                      {node.tag}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-teal-600 animate-ping" />
                  )}
                  <ChevronRight
                    className={`w-4 h-4 ${isSelected ? 'text-teal-600' : 'text-slate-300'}`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Active Node Deep-Dive (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center font-bold">
                  <selectedNode.icon className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">
                    {selectedNode.title}
                  </h2>
                  <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                    {selectedNode.tag}
                  </span>
                </div>
              </div>

              <Link
                to={selectedNode.link}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
              >
                <span>Launch Screen</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {selectedNode.description}
            </p>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                Synchronized Data Automations:
              </span>
              <div className="space-y-2">
                {selectedNode.integrations.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Architecture Data Bridge Indicator */}
            <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-200 flex items-center justify-between text-xs text-teal-900">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-700" />
                <span>Zero Latency · Microservice Event Bus</span>
              </div>
              <span className="font-mono text-[11px] font-bold">99.98% Uptime</span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={() => navigate('/onboarding/create-business')}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back: Setup Wizard</span>
            </button>

            <button
              onClick={() => navigate('/onboarding/getting-started')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-700/20 transition-all hover:scale-[1.01]"
            >
              <span>Next: Getting-Started Checklist</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
