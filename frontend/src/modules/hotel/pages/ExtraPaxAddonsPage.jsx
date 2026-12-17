import React, { useState, useEffect } from 'react';
import {
  Users,
  Clock,
  Plus,
  Save,
  CheckCircle2,
  DollarSign,
  Layers,
  Baby,
  BedDouble,
  Sliders,
  ShieldCheck
} from 'lucide-react';
import { hotelApi } from '../api/hotelApi';
import { hotelRealtimeBus, HOTEL_EVENTS } from '../hooks/useHotelRealtime';

export default function ExtraPaxAddonsPage({ initialTab = 'extra-pax' }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [activeTab, setActiveTab] = useState(() => (initialTab === 'hourly' ? 'hourly' : 'extra-pax')); // extra-pax, hourly
  const [configs, setConfigs] = useState([]);
  const [hourlyConfig, setHourlyConfig] = useState({
    enabled: false,
    packHours: 3,
    checkInWindowStart: '08:00',
    checkInWindowEnd: '20:00',
    turnaroundBufferMin: 30,
    tariffRate: 999
  });

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const res = await hotelApi.getExtraPax();
        if (res?.configs) setConfigs(res.configs);
        if (res?.hourlyStayConfig) setHourlyConfig(res.hourlyStayConfig);
      } catch (e) {
        console.warn('Extra pax load fallback:', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleUpdateConfig = (index, field, value) => {
    setConfigs(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await Promise.all([
        hotelApi.updateHourlyStays({
          enabled: Boolean(hourlyConfig.enabled),
          packHours: Number(hourlyConfig.packHours || 3),
          checkInWindowStart: hourlyConfig.checkInWindowStart || '08:00',
          checkInWindowEnd: hourlyConfig.checkInWindowEnd || '20:00',
          turnaroundBufferMin: Number(hourlyConfig.turnaroundBufferMin ?? 30),
          tariffRate: Number(hourlyConfig.tariffRate ?? 999),
        }),
        ...configs.map((cfg) =>
          hotelApi.updateExtraPax({
            roomTypeId: cfg.roomTypeId,
            baseOccupancy: Number(cfg.baseOccupancy ?? 2),
            maxOccupancy: Number(cfg.maxOccupancy ?? 3),
            extraAdultCharge: Number(cfg.extraAdultCharge ?? 500),
            extraMattressCharge: Number(cfg.extraMattressCharge ?? 300),
            earlyCheckInFee: Number(cfg.earlyCheckInFee ?? 400),
            lateCheckOutFee: Number(cfg.lateCheckOutFee ?? 400),
            feeType: cfg.feeType || 'FLAT',
          }),
        ),
      ]);
      showToast('Extra pax & hourly stay settings saved and synced with User App!');
      hotelRealtimeBus.emit(HOTEL_EVENTS.RESTRICTION_CHANGED, { action: 'EXTRA_PAX_SAVED' });
    } catch (err) {
      showToast(err?.response?.data?.message || err?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHourly = async () => {
    const nextState = !hourlyConfig.enabled;
    setHourlyConfig(prev => ({ ...prev, enabled: nextState }));
    try {
      await hotelApi.updateHourlyStays({
        enabled: nextState,
        packHours: Number(hourlyConfig.packHours || 3),
        checkInWindowStart: hourlyConfig.checkInWindowStart || '08:00',
        checkInWindowEnd: hourlyConfig.checkInWindowEnd || '20:00',
        turnaroundBufferMin: Number(hourlyConfig.turnaroundBufferMin ?? 30),
        tariffRate: Number(hourlyConfig.tariffRate ?? 999),
      });
      showToast(`Hourly stays pack is now ${nextState ? 'ENABLED' : 'DISABLED'} on User App.`);
      hotelRealtimeBus.emit(HOTEL_EVENTS.RESTRICTION_CHANGED, { action: 'HOURLY_STAYS_TOGGLED', enabled: nextState });
    } catch (err) {
      setHourlyConfig(prev => ({ ...prev, enabled: !nextState }));
      showToast(err?.response?.data?.message || 'Failed to update hourly stay toggle.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">


      <main className="owner-page-container flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-700">
                Module 10: Extra Guests & Add-ons
              </span>
              <span className="text-xs font-semibold text-slate-400">• Occupancy & Flexible Stays</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">Extra Guests, Mattresses & Hourly Stays</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Set adult/child thresholds, extra mattress fees, early check-in tiers, and micro-stay packs.
            </p>
          </div>

          <button
            onClick={handleSaveAll}
            disabled={saving}
            className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition-colors self-start md:self-auto"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save All Configurations'}</span>
          </button>
        </div>

        {toast && (
          <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}

        {/* Tab Selection */}
        <div className="flex gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'extra-pax', label: '1. Extra Adult / Mattress / Early Check-In', icon: Users },
            { id: 'hourly', label: '2. Hourly Stays & Day-Use Packs', icon: Clock },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: EXTRA PAX CONFIG */}
        {activeTab === 'extra-pax' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {configs.map((cfg, i) => (
                <div
                  key={cfg.id || i}
                  className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="font-black text-sm text-slate-900">{cfg.roomTypeName}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        Base: {cfg.baseOccupancy} Pax
                      </span>
                    </div>

                    <div className="space-y-3 text-xs mt-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] uppercase font-bold text-slate-400">Base Occupancy</label>
                          <input
                            type="number"
                            value={cfg.baseOccupancy}
                            onChange={(e) => handleUpdateConfig(i, 'baseOccupancy', Number(e.target.value))}
                            className="w-full p-2 rounded-xl border border-slate-200 font-bold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-bold text-slate-400">Max Occupancy</label>
                          <input
                            type="number"
                            value={cfg.maxOccupancy}
                            onChange={(e) => handleUpdateConfig(i, 'maxOccupancy', Number(e.target.value))}
                            className="w-full p-2 rounded-xl border border-slate-200 font-bold"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] uppercase font-bold text-slate-400">Free Child Age Cutoff</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={cfg.freeChildAgeCutoff}
                              onChange={(e) => handleUpdateConfig(i, 'freeChildAgeCutoff', Number(e.target.value))}
                              className="w-full p-2 rounded-xl border border-slate-200 font-bold"
                            />
                            <span className="text-[10px] text-slate-400 font-bold">Yrs</span>
                          </div>
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-bold text-slate-400">Extra Adult Fee (₹)</label>
                          <input
                            type="number"
                            value={cfg.extraAdultCharge}
                            onChange={(e) => handleUpdateConfig(i, 'extraAdultCharge', Number(e.target.value))}
                            className="w-full p-2 rounded-xl border border-slate-200 font-bold text-teal-800"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] uppercase font-bold text-slate-400">Rollaway Mattress (₹)</label>
                          <input
                            type="number"
                            value={cfg.extraMattressCharge}
                            onChange={(e) => handleUpdateConfig(i, 'extraMattressCharge', Number(e.target.value))}
                            className="w-full p-2 rounded-xl border border-slate-200 font-bold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-bold text-slate-400">Early Check-In Fee (₹)</label>
                          <input
                            type="number"
                            value={cfg.earlyCheckInFee}
                            onChange={(e) => handleUpdateConfig(i, 'earlyCheckInFee', Number(e.target.value))}
                            className="w-full p-2 rounded-xl border border-slate-200 font-bold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-400">Late Check-Out Fee (₹)</label>
                        <input
                          type="number"
                          value={cfg.lateCheckOutFee}
                          onChange={(e) => handleUpdateConfig(i, 'lateCheckOutFee', Number(e.target.value))}
                          className="w-full p-2 rounded-xl border border-slate-200 font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                    <span>Charge Type: Flat ₹ per night</span>
                    <span className="text-teal-700 font-bold">Direct Folio Postable</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: HOURLY STAYS & DAY-USE */}
        {activeTab === 'hourly' && (
          <div className="max-w-2xl bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-base text-slate-900">Hourly Stays (Micro-Stay Packs)</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Allows pilgrims and transit travelers to book rooms for 3, 6, or 12 hours during the daytime window.
                </p>
              </div>

              <button
                onClick={handleToggleHourly}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  hourlyConfig.enabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                }`}
              >
                {hourlyConfig.enabled ? 'Enabled (ON)' : 'Disabled (OFF)'}
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Standard Pack Duration</label>
                  <select
                    value={hourlyConfig.packHours}
                    onChange={(e) => setHourlyConfig({ ...hourlyConfig, packHours: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                  >
                    <option value={3}>3 Hours Express Pack</option>
                    <option value={6}>6 Hours Half-Day Pack</option>
                    <option value={12}>12 Hours Transit Pack</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Pack Flat Tariff (₹)</label>
                  <input
                    type="number"
                    value={hourlyConfig.tariffRate}
                    onChange={(e) => setHourlyConfig({ ...hourlyConfig, tariffRate: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-bold text-teal-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Earliest Check-In Time</label>
                  <input
                    type="time"
                    value={hourlyConfig.checkInWindowStart}
                    onChange={(e) => setHourlyConfig({ ...hourlyConfig, checkInWindowStart: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Latest Check-In Time</label>
                  <input
                    type="time"
                    value={hourlyConfig.checkInWindowEnd}
                    onChange={(e) => setHourlyConfig({ ...hourlyConfig, checkInWindowEnd: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Housekeeping Turnaround Buffer (Minutes)</label>
                <input
                  type="number"
                  value={hourlyConfig.turnaroundBufferMin}
                  onChange={(e) => setHourlyConfig({ ...hourlyConfig, turnaroundBufferMin: Number(e.target.value) })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-bold"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Automatically holds room in "Vacant Dirty" state for this buffer before releasing to next booking.
                </span>
              </div>

              <div className="p-4 bg-teal-50 border border-teal-200 rounded-2xl flex items-center gap-2 text-teal-800">
                <ShieldCheck className="w-5 h-5 text-teal-600 shrink-0" />
                <span className="text-xs">
                  Feature flag <code className="bg-white px-1 py-0.5 rounded font-mono font-bold">hourly_stays</code> is synced in real-time with User Booking App search filters.
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

