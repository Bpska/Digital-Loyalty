import React, { useState } from 'react';
import { useMockSessionStore, ROLES } from '@/store/mockSessionStore';
import { 
  ShieldCheck, 
  Store, 
  Wifi, 
  WifiOff, 
  SlidersHorizontal, 
  Check, 
  X, 
  ChevronUp, 
  ChevronDown,
  Building2,
  UtensilsCrossed,
  Hotel,
  ShoppingBag,
  Pill,
  Stethoscope,
  RotateCcw
} from 'lucide-react';

export default function DevToolbar() {
  const [isOpen, setIsOpen] = useState(false);
  const {
    role,
    setRole,
    businessCategory,
    setBusinessCategory,
    modules,
    toggleModule,
    activeBranchId,
    setActiveBranch,
    branches,
    isOnline,
    toggleOnline
  } = useMockSessionStore();

  const currentRole = ROLES[role] || ROLES.OWNER;
  const currentBranch = branches.find((b) => b.id === activeBranchId) || branches[0];
  const activeVertical = (businessCategory || 'CAFE').toUpperCase();

  return (
    <div className="fixed bottom-3 right-3 z-50 print:hidden font-sans">
      {/* Minimized Pill */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-900 text-white shadow-xl border border-slate-700/60 backdrop-blur text-xs transition-all duration-200 hover:scale-105"
          title="Open KLYRO Dev Session Toolbar"
        >
          <span className="flex h-2 w-2 relative">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isOnline ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
          </span>
          <span className="font-semibold text-amber-300">
            {activeVertical === 'CAFE' ? '☕ Café Panel' : `${activeVertical} Panel`}
          </span>
          <span className="text-slate-400">|</span>
          <span className="font-medium text-slate-200">{currentRole.badge}</span>
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
        </button>
      )}

      {/* Expanded Dev Panel */}
      {isOpen && (
        <div className="w-96 rounded-2xl bg-slate-900/95 text-slate-100 shadow-2xl border border-slate-700/80 backdrop-blur-md p-4 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-xs">
                ☕
              </div>
              <div>
                <h4 className="text-xs font-bold text-white tracking-wide">Business Panel Switcher</h4>
                <p className="text-[10px] text-slate-400">Switch vertical panels (Cafe, Restro, Hotel, Rx, Kirana)</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={toggleOnline}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                  isOnline
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                    : 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
                }`}
                title="Toggle Online / Offline Network State"
              >
                {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                {isOnline ? 'Online' : 'Offline'}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Business Vertical Panel Switcher */}
          <div className="mt-3 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                <span>Select Business Panel</span>
              </label>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                Active: {activeVertical}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'CAFE', label: '☕ Café (5 Sections)', color: 'text-amber-300' },
                { id: 'RESTAURANT', label: '🍽️ Restaurant & F&B', color: 'text-rose-300' },
                { id: 'HOTEL', label: '🏨 Hotel PMS', color: 'text-indigo-300' },
                { id: 'PHARMACY', label: '💊 Pharmacy & Rx', color: 'text-emerald-300' },
                { id: 'KIRANA', label: '🛒 Kirana / Retail', color: 'text-blue-300' }
              ].map((panel) => {
                const isSelected = activeVertical === panel.id;
                return (
                  <button
                    key={panel.id}
                    onClick={() => setBusinessCategory(panel.id)}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold border transition-all text-left ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-500 text-white shadow-sm ring-1 ring-amber-400/40'
                        : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <span className="truncate">{panel.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 ml-1" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Role Switcher */}
          <div className="mt-3">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
                Simulated User Role
              </label>
              <span className="text-[10px] text-teal-400 font-mono">Active: {role}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.values(ROLES).map((r) => {
                const isSelected = r.id === role;
                return (
                  <button
                    key={r.id}
                    onClick={() => setRole(r.id)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all text-left ${
                      isSelected
                        ? 'bg-teal-600/30 border-teal-500 text-teal-200 shadow-sm'
                        : 'bg-slate-800/60 border-slate-700/50 text-slate-300 hover:bg-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <span className="truncate">{r.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-teal-400 shrink-0 ml-1" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Branch Switcher */}
          <div className="mt-3">
            <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">
              Outlet / Branch
            </label>
            <div className="space-y-1">
              {branches.map((b) => {
                const isSelected = b.id === activeBranchId;
                return (
                  <button
                    key={b.id}
                    onClick={() => setActiveBranch(b.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border transition-colors text-left ${
                      isSelected
                        ? 'bg-primary/20 border-teal-500 text-white font-medium'
                        : 'bg-slate-800/40 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <div className="font-medium">{b.name}</div>
                      <div className="text-[10px] text-slate-400">{b.type} · GST: {b.gstin.slice(0, 10)}...</div>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-teal-400 shrink-0 ml-2" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Business Modules Toggle */}
          <div className="mt-3">
            <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">
              Vertical Modules (Toggles Navigation Visibility)
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { key: 'restaurant', label: 'Restaurant & KDS', icon: UtensilsCrossed },
                { key: 'hotel', label: 'Hotel PMS', icon: Hotel },
                { key: 'retail', label: 'Retail / Kirana', icon: ShoppingBag },
                { key: 'pharmacy', label: 'Pharmacy & Expiry', icon: Pill },
                { key: 'clinic', label: 'Clinic Billing', icon: Stethoscope }
              ].map(({ key, label, icon: Icon }) => {
                const active = !!modules[key];
                return (
                  <button
                    key={key}
                    onClick={() => toggleModule(key)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-slate-800 border-teal-500/60 text-slate-100'
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-400 line-through opacity-70'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-teal-400' : 'text-slate-600'}`} />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer note */}
          <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500">
            <span>Changes persist across navigation</span>
            <span className="font-mono text-slate-400">Ctrl+K for Quick Search</span>
          </div>
        </div>
      )}
    </div>
  );
}
