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
  Sliders
} from 'lucide-react';
import { hotelApi } from '../api/hotelApi';
import { hotelRealtimeBus, HOTEL_EVENTS } from '../hooks/useHotelRealtime';
import { safeErrorMessage } from '@/core/api/apiError';

const defaultHourlyConfig = { enabled: false, packHours: 3, checkInWindowStart: '08:00', checkInWindowEnd: '20:00', turnaroundBufferMin: 30, tariffRate: 999 };

export default function ExtraPaxAddonsPage({ initialTab = 'extra-pax', propertyId }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [activeTab, setActiveTab] = useState(() => (initialTab === 'hourly' ? 'hourly' : 'extra-pax')); // extra-pax, hourly
  const [configs, setConfigs] = useState([]);
  const [properties, setProperties] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [hourlyConfig, setHourlyConfig] = useState(defaultHourlyConfig);
  const [loadedPropertyId, setLoadedPropertyId] = useState('');
  const activePropertyId = propertyId || selectedId;

  useEffect(() => {
    if (propertyId) return;
    let current = true;
    hotelApi.getProperties().then(response => {
      if (!current) return;
      const list = Array.isArray(response) ? response : response?.data ?? [];
      setProperties(list);
      const saved = localStorage.getItem('klyro_selected_hotel_property_id');
      setSelectedId(list.find(item => item.id === saved)?.id || list[0]?.id || '');
      if (!list.length) setLoading(false);
    }).catch(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [propertyId]);

  useEffect(() => {
    if (!activePropertyId) return;
    let current = true;
    async function loadData() {
      setLoading(true);
      setLoadedPropertyId('');
      try {
        const response = await hotelApi.getExtraPax(activePropertyId);
        const res = response?.data ?? response;
        if (!current) return;
        setConfigs(res?.configs ?? []);
        setHourlyConfig(res?.hourlyStayConfig ?? defaultHourlyConfig);
        setLoadedPropertyId(activePropertyId);
      } catch (e) {
        if (current) {
          setConfigs([]);
          setHourlyConfig(defaultHourlyConfig);
          setToast('Could not load hourly settings for this property.');
        }
      } finally {
        if (current) setLoading(false);
      }
    }
    loadData();
    return () => { current = false; };
  }, [activePropertyId]);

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

  const handleSave = async (event) => {
    event.preventDefault();
    if (!activePropertyId || loadedPropertyId !== activePropertyId || loading) return;
    const savingHourly = activeTab === 'hourly';
    if (savingHourly && hourlyConfig.checkInWindowStart > hourlyConfig.checkInWindowEnd) {
      showToast('Latest check-in must be at or after earliest check-in.');
      return;
    }
    setSaving(true);
    try {
      if (savingHourly) {
        await hotelApi.updateHourlyStays({
          enabled: hourlyConfig.enabled,
          packHours: Number(hourlyConfig.packHours),
          checkInWindowStart: hourlyConfig.checkInWindowStart,
          checkInWindowEnd: hourlyConfig.checkInWindowEnd,
          turnaroundBufferMin: Number(hourlyConfig.turnaroundBufferMin),
          tariffRate: Number(hourlyConfig.tariffRate),
        }, activePropertyId);
      } else {
        await Promise.all(configs.map((cfg) =>
          hotelApi.updateExtraPax({
            roomTypeId: cfg.roomTypeId,
            baseOccupancy: Number(cfg.baseOccupancy ?? 2),
            maxOccupancy: Number(cfg.maxOccupancy ?? 3),
            extraAdultCharge: Number(cfg.extraAdultCharge ?? 500),
            extraMattressCharge: Number(cfg.extraMattressCharge ?? 300),
            earlyCheckInFee: Number(cfg.earlyCheckInFee ?? 400),
            lateCheckOutFee: Number(cfg.lateCheckOutFee ?? 400),
            feeType: cfg.feeType || 'FLAT',
          }, activePropertyId),
        ));
      }
      showToast(savingHourly ? 'Hourly booking settings saved.' : 'Extra guest settings saved.');
      hotelRealtimeBus.emit(HOTEL_EVENTS.RESTRICTION_CHANGED, { action: savingHourly ? 'HOURLY_STAYS_SAVED' : 'EXTRA_PAX_SAVED' });
    } catch (err) {
      showToast(safeErrorMessage(err, 'Failed to save settings.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">


      <main className="flex-1">
        <form onSubmit={handleSave} className="owner-page-container p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6">
        {!propertyId && properties.length > 1 && (
          <label className="grid max-w-sm gap-1 text-sm font-semibold">
            Hotel property
            <select className="rounded-lg border p-2" value={selectedId} disabled={saving} onChange={event => { setLoading(true); setSelectedId(event.target.value); }}>
              {properties.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        )}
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
            type="submit"
            disabled={saving || loading || !activePropertyId || loadedPropertyId !== activePropertyId}
            className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition-colors self-start md:self-auto"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving…' : activeTab === 'hourly' ? 'Save hourly settings' : 'Save extra guest settings'}</span>
          </button>
        </div>

        {toast && (
          <div role="status" className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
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
              type="button"
              disabled={saving}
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
          <fieldset disabled={saving || loading || loadedPropertyId !== activePropertyId} className="max-w-2xl bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <label className="flex items-center gap-2 border-b border-slate-100 pb-4 text-sm font-bold">
              <input type="checkbox" checked={hourlyConfig.enabled} onChange={event => setHourlyConfig(prev => ({ ...prev, enabled: event.target.checked }))} />
              Accept hourly bookings
            </label>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="hourly-duration" className="font-bold text-slate-700 block mb-1">Stay duration</label>
                  <select
                    id="hourly-duration"
                    value={hourlyConfig.packHours}
                    onChange={(e) => setHourlyConfig({ ...hourlyConfig, packHours: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                  >
                    <option value={3}>3 hours</option>
                    <option value={6}>6 hours</option>
                    <option value={12}>12 hours</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="hourly-price" className="font-bold text-slate-700 block mb-1">Price per stay (₹)</label>
                  <input
                    id="hourly-price"
                    type="number"
                    required
                    min="0.01"
                    max="99999999.99"
                    step="0.01"
                    value={hourlyConfig.tariffRate}
                    onChange={(e) => setHourlyConfig({ ...hourlyConfig, tariffRate: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-bold text-teal-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="hourly-start" className="font-bold text-slate-700 block mb-1">Earliest check-in</label>
                  <input
                    id="hourly-start"
                    type="time"
                    required
                    value={hourlyConfig.checkInWindowStart}
                    onChange={(e) => setHourlyConfig({ ...hourlyConfig, checkInWindowStart: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label htmlFor="hourly-end" className="font-bold text-slate-700 block mb-1">Latest check-in</label>
                  <input
                    id="hourly-end"
                    type="time"
                    required
                    value={hourlyConfig.checkInWindowEnd}
                    onChange={(e) => setHourlyConfig({ ...hourlyConfig, checkInWindowEnd: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="hourly-buffer" className="font-bold text-slate-700 block mb-1">Time between bookings (minutes)</label>
                <input
                  id="hourly-buffer"
                  type="number"
                  required
                  min="0"
                  max="1440"
                  value={hourlyConfig.turnaroundBufferMin}
                  onChange={(e) => setHourlyConfig({ ...hourlyConfig, turnaroundBufferMin: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-bold"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Reserves time for housekeeping before the next guest can arrive.
                </span>
              </div>

            </div>
          </fieldset>
        )}
        </form>
      </main>
    </div>
  );
}

