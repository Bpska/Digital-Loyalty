import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useState, useEffect, useCallback } from 'react';
import { settingsApi } from '@/modules/settings/api/settingsApi';
import NavbarPositionCard from '@/modules/settings/components/NavbarPositionCard';
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore } from '@/store/mockSessionStore';
import {
  UtensilsCrossed,
  Hotel,
  Pill,
  ShoppingBag,
  Sparkles,
  RotateCcw,
  Save,
  CheckCircle2,
  X,
  Layers,
  Activity
} from 'lucide-react';

// Display metadata for the module keys the backend exposes (GET /tenancy/modules).
const MODULE_META = {
  restaurant: {
    name: 'Restaurant & Kitchen',
    category: 'Dining & Kitchen',
    icon: UtensilsCrossed,
    description: 'Dine-in floor plan, table management, KOT routing and kitchen display.'
  },
  hotel: {
    name: 'Hotel PMS',
    category: 'Hospitality',
    icon: Hotel,
    description: 'Room tape chart, guest folios, housekeeping and night audit.'
  },
  retail: {
    name: 'Retail & Supermarket',
    category: 'Retail',
    icon: ShoppingBag,
    description: 'Barcode POS billing, stock management and cashier shift reconciliation.'
  },
  pharmacy: {
    name: 'Pharmacy & Dispensary',
    category: 'Healthcare',
    icon: Pill,
    description: 'Batch expiry tracking, scheduled drug register and prescription dispensing.'
  },
  clinic: {
    name: 'Clinic & Wellness',
    category: 'Healthcare',
    icon: Sparkles,
    description: 'Appointments, consultations and treatment sessions.'
  }
};

const prettyKey = (key) => key.charAt(0).toUpperCase() + key.slice(1);

export default function BusinessModulesPage() {
  const { user } = useAuthStore();
  const { businessCategory } = useMockSessionStore();
  const activeCat = String(
    user?.businessCategory || user?.business?.category || businessCategory || 'CAFE',
  )
    .trim()
    .toUpperCase();
  const isCafeMode =
    activeCat.includes('CAFE') ||
    activeCat.includes('COFFEE') ||
    activeCat.includes('BAKERY') ||
    activeCat === 'RESTAURANT';

  const [serverState, setServerState] = useState({});
  const [modules, setModules] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [saveTime, setSaveTime] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const modMap = await settingsApi.getBusinessModules();
      const map = modMap && typeof modMap === 'object' ? modMap : {};
      setServerState(map);
      setModules(map);
      setError('');
    } catch (err) {
      setError(err?.message || 'Failed to load modules');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const keys = Object.keys(modules).filter((k) =>
    isCafeMode ? k === 'restaurant' : true,
  );
  const activeModulesCount = keys.filter((k) => modules[k]).length;
  const dirtyKeys = keys.filter((k) => modules[k] !== serverState[k]);

  const toggleModule = (key) => {
    setModules((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const flash = (message) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3500);
  };

  const handleSave = useCallback(async () => {
    if (dirtyKeys.length === 0) return;
    setSaving(true);
    try {
      for (const key of dirtyKeys) {
        await settingsApi.toggleBusinessModule(key, modules[key]);
      }
      setServerState({ ...modules });
      setSaveTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      flash('Module configuration saved.');
    } catch (err) {
      flash(err?.message || 'Could not save module configuration.');
    } finally {
      setSaving(false);
    }
  }, [dirtyKeys, modules]);

  const handleReset = () => {
    setModules(serverState);
    flash('Unsaved changes discarded.');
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
  }, [handleSave]);

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-900 pb-16 antialiased">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed bottom-6 right-8 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 transition-all duration-300 z-50 border border-slate-700">
          <CheckCircle2 className="h-5 w-5 text-teal-400 shrink-0" />
          <div className="flex flex-col">
            <span className="text-xs font-bold">{toastMessage}</span>
            {saveTime && <span className="text-[10px] text-slate-400">Last saved at {saveTime}</span>}
          </div>
          <button onClick={() => setShowToast(false)} className="ml-3 text-slate-400 hover:text-white transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="owner-page-container p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-7xl mx-auto w-full">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            Could not load modules: {error}
          </div>
        )}

        {/* Header Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-sm">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[11px] font-black uppercase tracking-wider border border-teal-200/60">
                <Layers className="h-3 w-3" /> Core System Architecture
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Business Modules
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500 max-w-2xl">
              Toggle the operational modules enabled for your business.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-center shrink-0">
            <button
              onClick={handleReset}
              disabled={dirtyKeys.length === 0}
              className="h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center gap-1.5 text-xs font-bold border border-slate-200 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              <span>Discard</span>
            </button>
            <button
              onClick={handleSave}
              disabled={saving || dirtyKeys.length === 0}
              className="h-10 px-5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white transition-all shadow-md shadow-teal-600/20 flex items-center gap-2 text-xs font-bold active:scale-95 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              <kbd className="hidden sm:inline-block text-[10px] bg-white/20 text-white px-1.5 py-0.5 rounded font-mono font-bold">Ctrl+S</kbd>
            </button>
          </div>
        </div>

        {/* Workspace Layout Customization */}
        <NavbarPositionCard />

        {/* Modules */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-2 h-6 bg-indigo-600 rounded-full"></div>
              <h2 className="text-lg font-black text-slate-900">Operational Modules</h2>
              <CountBadge count={activeModulesCount} className="text-xs font-bold text-indigo-800 bg-indigo-100/80 px-2.5 py-0.5 rounded-full border border-indigo-200">
                {activeModulesCount} of {keys.length} enabled
              </CountBadge>
            </div>
          </div>

          {keys.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs font-semibold text-slate-400">
              {loading ? 'Loading modules...' : 'No modules returned by the server.'}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {keys.map((key) => {
              const meta = MODULE_META[key] || {};
              const ModIcon = meta.icon || Activity;
              const enabled = Boolean(modules[key]);
              return (
                <div
                  key={key}
                  className={`rounded-3xl p-5 border shadow-sm flex flex-col justify-between transition-all duration-200 ${
                    enabled
                      ? 'bg-white border-indigo-200/80 hover:border-indigo-400/80 ring-1 ring-indigo-500/5'
                      : 'bg-slate-50/70 border-slate-200/80 opacity-80'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                            enabled
                              ? 'bg-indigo-50 text-indigo-600 border-indigo-200/80'
                              : 'bg-slate-200 text-slate-500 border-slate-300'
                          }`}
                        >
                          <ModIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-slate-900 leading-snug">{meta.name || prettyKey(key)}</h4>
                          <span className="text-[11px] font-bold text-slate-400">{meta.category || 'Module'}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleModule(key)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          enabled ? 'bg-indigo-600' : 'bg-slate-300'
                        }`}
                        aria-label={`Toggle ${meta.name || prettyKey(key)}`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                            enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed font-medium min-h-[40px]">{meta.description || ''}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] px-2.5 py-0.5 rounded-md bg-slate-100 font-bold text-slate-600 border border-slate-200/60">
                      {key}
                    </span>
                    <span className={`text-xs font-black ${enabled ? 'text-indigo-600' : 'text-slate-400'}`}>
                      {enabled ? 'Enabled' : 'Disabled'}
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
