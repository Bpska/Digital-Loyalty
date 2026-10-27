import React, { useState, useEffect } from 'react';
import { initialBusinessArchetypes, initialOperationalModules } from '../data/settingsMockData';
import { settingsApi } from '@/modules/settings/api/settingsApi';
import {
  Coffee,
  UtensilsCrossed,
  Hotel,
  Pill,
  ShoppingBag,
  Sparkles,
  ChefHat,
  Receipt,
  AlertTriangle,
  Gift,
  Cloud,
  ShieldCheck,
  RotateCcw,
  Save,
  CheckCircle2,
  X,
  Layers,
  Check,
  Building2,
  Activity
} from 'lucide-react';

const ARCHETYPE_ICONS = {
  cafe: Coffee,
  restaurant: UtensilsCrossed,
  hotel: Hotel,
  pharmacy: Pill,
  supermarket: ShoppingBag,
  clinic: Sparkles
};

const MODULE_ICONS = {
  mod_kot: ChefHat,
  mod_folio: Receipt,
  mod_batch: AlertTriangle,
  mod_loyalty: Gift,
  mod_cloud_sync: Cloud,
  mod_audit_trail: ShieldCheck
};

export default function BusinessModulesPage() {
  const [archetypes, setArchetypes] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_archetypes');
      return saved ? JSON.parse(saved) : initialBusinessArchetypes;
    } catch {
      return initialBusinessArchetypes;
    }
  });
  const [modules, setModules] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_modules');
      return saved ? JSON.parse(saved) : initialOperationalModules;
    } catch {
      return initialOperationalModules;
    }
  });
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [saveTime, setSaveTime] = useState('');

  const activeArchetypesCount = archetypes.filter(a => a.active).length;
  const activeModulesCount = modules.filter(m => m.enabled).length;

  useEffect(() => {
    async function loadBackendModules() {
      try {
        const modMap = await settingsApi.getBusinessModules();
        if (modMap && typeof modMap === 'object') {
          setModules((prev) =>
            prev.map((m) => {
              const key = m.id.replace('mod_', '');
              if (modMap[key] !== undefined) {
                return { ...m, enabled: modMap[key] };
              }
              return m;
            })
          );
        }
      } catch (err) {
        console.warn('Failed to load modules from API:', err);
      }
    }
    loadBackendModules();
  }, []);

  const toggleArchetype = (id) => {
    setArchetypes(prev => prev.map(item => item.id === id ? { ...item, active: !item.active } : item));
  };

  const toggleModule = (id) => {
    setModules(prev => prev.map(item => item.id === id ? { ...item, enabled: !item.enabled } : item));
  };

  const handleSave = async () => {
    try {
      for (const m of modules) {
        const key = m.id.replace('mod_', '');
        await settingsApi.toggleBusinessModule(key, m.enabled);
      }
      setToastMessage('Module configuration successfully saved to PostgreSQL database.');
    } catch (err) {
      console.error('Failed to save modules to API:', err);
      setToastMessage('Configuration updated locally.');
    }
    localStorage.setItem('klyro_archetypes', JSON.stringify(archetypes));
    localStorage.setItem('klyro_modules', JSON.stringify(modules));
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST';
    setSaveTime(timeStr);
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 3500);
  };

  const handleReset = () => {
    setArchetypes(initialBusinessArchetypes);
    setModules(initialOperationalModules);
    setToastMessage('Configurations restored to default enterprise baseline.');
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 3000);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [archetypes, modules]);

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-900 pb-16 antialiased">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed bottom-6 right-8 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 transition-all duration-300 z-50 border border-slate-700 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400 shrink-0" />
          <div className="flex flex-col">
            <span className="text-xs font-bold">{toastMessage}</span>
            {saveTime && <span className="text-[10px] text-slate-400">Saved at {saveTime}</span>}
          </div>
          <button 
            onClick={() => setShowToast(false)} 
            className="ml-3 text-slate-400 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Container */}
      <div className="p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-7xl mx-auto w-full">
        {/* Header Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-sm">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[11px] font-black uppercase tracking-wider border border-teal-200/60">
                <Layers className="h-3 w-3" /> Core System Architecture
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200/60">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Cluster Synchronized
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Business Types &amp; Operational Modules
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500 max-w-2xl">
              Configure active vertical archetypes and toggle operational feature modules across your multi-unit business counters.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-center shrink-0">
            <button
              onClick={handleReset}
              className="h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center gap-1.5 text-xs font-bold border border-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              <span>Reset</span>
            </button>
            <button
              onClick={handleSave}
              className="h-10 px-5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white transition-all shadow-md shadow-teal-600/20 flex items-center gap-2 text-xs font-bold active:scale-95"
            >
              <Save className="h-4 w-4" />
              <span>Save Changes</span>
              <kbd className="hidden sm:inline-block text-[10px] bg-white/20 text-white px-1.5 py-0.5 rounded font-mono font-bold">Ctrl+S</kbd>
            </button>
          </div>
        </div>

        {/* Section 1: Vertical Archetypes */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-2 h-6 bg-teal-600 rounded-full"></div>
              <h2 className="text-lg font-black text-slate-900">Business Types (Vertical Archetypes)</h2>
              <span className="text-xs font-bold text-teal-800 bg-teal-100/80 px-2.5 py-0.5 rounded-full border border-teal-200">
                {activeArchetypesCount} of {archetypes.length} active
              </span>
            </div>
            <span className="text-xs font-medium text-slate-500">
              Archetypes adjust table layouts, inventory engines, and terminal behaviors
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {archetypes.map((archetype) => {
              const IconComponent = ARCHETYPE_ICONS[archetype.id] || Building2;
              return (
                <div
                  key={archetype.id}
                  className={`rounded-3xl p-5 flex flex-col justify-between shadow-sm transition-all duration-200 relative overflow-hidden border ${
                    archetype.active
                      ? 'bg-white border-teal-500/40 ring-2 ring-teal-500/10'
                      : 'bg-slate-50 border-slate-200/80 opacity-75'
                  }`}
                >
                  <div className="space-y-4">
                    {/* Card Top: Icon, Name, Toggle */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                          archetype.active 
                            ? 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/20' 
                            : 'bg-slate-200 text-slate-600 border-slate-300'
                        }`}>
                          <IconComponent className="h-6 w-6" />
                        </div>
                        <div>
                          <h3 className="text-base font-black text-slate-900 leading-tight">{archetype.name}</h3>
                          <span className="text-xs font-bold text-slate-500">{archetype.subtitle}</span>
                        </div>
                      </div>

                      {/* Custom Toggle Switch */}
                      <button
                        type="button"
                        onClick={() => toggleArchetype(archetype.id)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          archetype.active ? 'bg-teal-600' : 'bg-slate-300'
                        }`}
                        aria-label={`Toggle ${archetype.name}`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                            archetype.active ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed font-medium min-h-[36px]">
                      {archetype.description}
                    </p>

                    {/* Capabilities Badge List */}
                    <div className="bg-slate-50/80 rounded-2xl p-3 border border-slate-200/80">
                      <span className="text-[10px] uppercase tracking-wider font-black text-slate-500 block mb-2">
                        Activated Capabilities
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {archetype.capabilities.map((cap, i) => (
                          <span
                            key={i}
                            className="text-[11px] bg-white text-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 font-semibold shadow-2xs"
                          >
                            {cap}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Outlets Status */}
                  <div className="pt-3 flex items-center justify-between border-t border-slate-100 mt-4">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${archetype.active ? 'bg-teal-500 animate-pulse' : 'bg-slate-400'}`}></span>
                      <span className={`text-xs font-bold ${archetype.active ? 'text-teal-700' : 'text-slate-400'}`}>
                        {archetype.activeOutlets}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-slate-500 truncate max-w-[170px]" title={archetype.outletsSummary}>
                      {archetype.outletsSummary}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 2: Operational Feature Modules */}
        <div className="flex flex-col gap-4 mt-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-2 h-6 bg-indigo-600 rounded-full"></div>
              <h2 className="text-lg font-black text-slate-900">Operational Feature Modules</h2>
              <span className="text-xs font-bold text-indigo-800 bg-indigo-100/80 px-2.5 py-0.5 rounded-full border border-indigo-200">
                {activeModulesCount} of {modules.length} enabled
              </span>
            </div>
            <span className="text-xs font-medium text-slate-500">
              Enables or disables system workflows across POS, KDS, inventory, and back-office
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {modules.map((mod) => {
              const ModIcon = MODULE_ICONS[mod.id] || Activity;
              return (
                <div
                  key={mod.id}
                  className={`rounded-3xl p-5 border shadow-sm flex flex-col justify-between transition-all duration-200 ${
                    mod.enabled 
                      ? 'bg-white border-indigo-200/80 hover:border-indigo-400/80 ring-1 ring-indigo-500/5' 
                      : 'bg-slate-50/70 border-slate-200/80 opacity-80'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                          mod.enabled
                            ? 'bg-indigo-50 text-indigo-600 border-indigo-200/80'
                            : 'bg-slate-200 text-slate-500 border-slate-300'
                        }`}>
                          <ModIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-slate-900 leading-snug">{mod.name}</h4>
                          <span className="text-[11px] font-bold text-slate-400">{mod.category}</span>
                        </div>
                      </div>

                      {/* Custom Toggle Switch */}
                      <button
                        type="button"
                        onClick={() => toggleModule(mod.id)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          mod.enabled ? 'bg-indigo-600' : 'bg-slate-300'
                        }`}
                        aria-label={`Toggle ${mod.name}`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                            mod.enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed font-medium min-h-[40px]">
                      {mod.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] px-2.5 py-0.5 rounded-md bg-slate-100 font-bold text-slate-600 border border-slate-200/60">
                      {mod.badge}
                    </span>
                    <span className={`text-xs font-black ${mod.enabled ? 'text-indigo-600' : 'text-slate-400'}`}>
                      {mod.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
