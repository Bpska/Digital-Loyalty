import React from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useMockSessionStore } from '@/store/mockSessionStore';
import {
  ArrowLeft,
  WifiOff,
  ShoppingBag,
  CreditCard,
  Pill,
  Stethoscope,
  Maximize2,
  Minimize2,
  Clock,
  Layers,
  HelpCircle
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';
import DevToolbar from './DevToolbar';

export default function PosLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { isOnline, getActiveBranch, modules, role, loadBranches } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  React.useEffect(() => {
    loadBranches?.();
  }, [loadBranches]);

  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  const posModes = [
    { label: 'Counter POS', path: '/pos/counter', icon: CreditCard, visible: true },
    { label: 'Fast Retail', path: '/pos/terminal', icon: ShoppingBag, visible: !!modules.retail },
    { label: 'Pharmacy (Rx)', path: '/pos/pharmacy', icon: Pill, visible: !!modules.pharmacy },
    { label: 'Clinic OPD', path: '/pos/clinic', icon: Stethoscope, visible: !!modules.clinic }
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans select-none antialiased">
      {/* Top POS Terminal Banner */}
      <header className="h-12 bg-slate-950 border-b border-slate-800 px-3 flex items-center justify-between shrink-0">
        {/* Left: Back to Admin, Branch, Register */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
            title="Exit POS to Admin Dashboard"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Admin</span>
          </button>

          <div className="h-4 w-px bg-slate-800 hidden sm:block" />

          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-bold text-white tracking-wide truncate max-w-[160px]">
              {activeBranch?.name || 'Main Branch'}
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30">
              REG-01
            </span>
          </div>
        </div>

        {/* Center: Mode Switcher */}
        <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-xl border border-slate-800">
          {posModes
            .filter((m) => m.visible)
            .map((mode) => {
              const Icon = mode.icon;
              const isActive = pathname === mode.path;
              return (
                <NavLink
                  key={mode.path}
                  to={mode.path}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{mode.label}</span>
                </NavLink>
              );
            })}
        </div>

        {/* Right: Network Status, Fullscreen */}
        <div className="flex items-center gap-2">
          {!isOnline ? (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-semibold animate-pulse">
              <WifiOff className="w-3 h-3 text-amber-400" />
              <span>Offline (Local Queue)</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="hidden sm:inline">Online (Cloud Sync)</span>
            </div>
          )}

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Offline Mode Warning Banner (Screen 26 equivalent) */}
      {!isOnline && (
        <div className="bg-amber-600 text-white px-4 py-1.5 text-xs font-medium flex items-center justify-between shadow-inner">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4" />
            <span>
              <strong>OFFLINE BILLING ACTIVE:</strong> Internet disconnected. Invoices will be saved locally with consecutive offline series (OFF-2026-...) and automatically uploaded once connected.
            </span>
          </div>
          <span className="font-mono text-[11px] bg-black/20 px-2 py-0.5 rounded">
            3 Invoices In Queue
          </span>
        </div>
      )}

      {/* POS Content Viewport */}
      <main className="flex-1 flex flex-col min-h-0 bg-slate-900 overflow-hidden">
        <Outlet />
      </main>

      {/* Bottom Keyboard Shortcuts Legend (POS standard F-keys) */}
      <footer className="h-9 bg-slate-950 border-t border-slate-800 px-4 flex items-center justify-between text-xs text-slate-400 shrink-0">
        <div className="flex items-center gap-4 overflow-x-auto">
          <span className="flex items-center gap-1">
            <KeyHint combo="F2" /> <span className="text-slate-300">New Bill</span>
          </span>
          <span className="flex items-center gap-1">
            <KeyHint combo="F4" /> <span className="text-slate-300">Discount</span>
          </span>
          <span className="flex items-center gap-1">
            <KeyHint combo="F8" /> <span className="text-slate-300">Hold Bill</span>
          </span>
          <span className="flex items-center gap-1">
            <KeyHint combo="F12" /> <span className="text-slate-300">Tender / Pay</span>
          </span>
          <span className="flex items-center gap-1">
            <KeyHint combo="ESC" /> <span className="text-slate-300">Clear</span>
          </span>
        </div>

        <div className="text-[11px] text-slate-500 hidden sm:block font-mono">
          KLYRO POS v2.4 · Fastify Cashier Engine
        </div>
      </footer>

      <DevToolbar />
    </div>
  );
}
