import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  CheckCircle2,
  Clock,
  Layers,
  RefreshCw,
  Save,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import { safeErrorMessage } from '@/core/api/apiError';
import { hotelApi } from '../api/hotelApi';
import { HOTEL_EVENTS, hotelRealtimeBus } from '../hooks/useHotelRealtime';

const DEFAULT_HOURLY_CONFIG = {
  enabled: false,
  packHours: 3,
  checkInWindowStart: '08:00',
  checkInWindowEnd: '20:00',
  turnaroundBufferMin: 30,
  tariffRate: 999,
};

function formatTime12(hhmm = '08:00') {
  const [hRaw, mRaw] = String(hhmm).split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

function addMinutesToTime(hhmm = '08:00', addMin = 0) {
  const [hRaw, mRaw] = String(hhmm).split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '—';
  const total = (h * 60 + m + addMin) % (24 * 60);
  const outH = Math.floor(total / 60);
  const outM = total % 60;
  return formatTime12(`${String(outH).padStart(2, '0')}:${String(outM).padStart(2, '0')}`);
}

export default function ExtraPaxAddonsPage({ initialTab = 'extra-pax', propertyId }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState(() =>
    initialTab === 'hourly' ? 'hourly' : 'extra-pax',
  );
  const [configs, setConfigs] = useState([]);
  const [properties, setProperties] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [hourlyConfig, setHourlyConfig] = useState(DEFAULT_HOURLY_CONFIG);
  const [loadedPropertyId, setLoadedPropertyId] = useState('');

  const activePropertyId = propertyId || selectedId;

  useEffect(() => {
    setActiveTab(initialTab === 'hourly' ? 'hourly' : 'extra-pax');
  }, [initialTab]);

  useEffect(() => {
    if (propertyId) return;
    let alive = true;
    hotelApi
      .getProperties()
      .then((response) => {
        if (!alive) return;
        const list = Array.isArray(response)
          ? response
          : Array.isArray(response?.properties)
            ? response.properties
            : Array.isArray(response?.data)
              ? response.data
              : [];
        setProperties(list);
        const saved = localStorage.getItem('klyro_selected_hotel_property_id');
        setSelectedId(list.find((item) => item.id === saved)?.id || list[0]?.id || '');
        if (!list.length) setLoading(false);
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [propertyId]);

  const loadData = useCallback(async (propId) => {
    if (!propId) return;
    setLoading(true);
    setError('');
    setLoadedPropertyId('');
    try {
      const response = await hotelApi.getExtraPax(propId);
      const res = response?.data ?? response ?? {};
      const savedConfigs = Array.isArray(res.configs) ? res.configs : [];
      const roomTypes = Array.isArray(res.roomTypes) ? res.roomTypes : [];
      const savedByRoomType = new Map(savedConfigs.map((c) => [c.roomTypeId, c]));

      // Merge every active room type with its saved ExtraPaxConfig (or sensible defaults)
      const merged =
        roomTypes.length > 0
          ? roomTypes
              .filter((rt) => rt.isActive !== false)
              .map((rt) => {
                const existing = savedByRoomType.get(rt.id);
                return {
                  id: existing?.id || `draft-${rt.id}`,
                  roomTypeId: rt.id,
                  roomTypeName: rt.name || 'Room Category',
                  baseOccupancy: Number(existing?.baseOccupancy ?? rt.baseOccupancy ?? 2),
                  maxOccupancy: Number(existing?.maxOccupancy ?? rt.maxOccupancy ?? 3),
                  freeChildAgeCutoff: Number(existing?.freeChildAgeCutoff ?? 5),
                  extraAdultCharge: Number(existing?.extraAdultCharge ?? 500),
                  extraMattressCharge: Number(existing?.extraMattressCharge ?? 300),
                  earlyCheckInFee: Number(existing?.earlyCheckInFee ?? 400),
                  lateCheckOutFee: Number(existing?.lateCheckOutFee ?? 400),
                  feeType: existing?.feeType || 'FLAT',
                };
              })
          : savedConfigs.map((c) => ({
              ...c,
              roomTypeName: c.roomTypeName || 'Room Category',
              baseOccupancy: Number(c.baseOccupancy ?? 2),
              maxOccupancy: Number(c.maxOccupancy ?? 3),
              freeChildAgeCutoff: Number(c.freeChildAgeCutoff ?? 5),
              extraAdultCharge: Number(c.extraAdultCharge ?? 500),
              extraMattressCharge: Number(c.extraMattressCharge ?? 300),
              earlyCheckInFee: Number(c.earlyCheckInFee ?? 400),
              lateCheckOutFee: Number(c.lateCheckOutFee ?? 400),
              feeType: c.feeType || 'FLAT',
            }));

      setConfigs(merged);
      setHourlyConfig(
        res.hourlyStayConfig
          ? {
              enabled: Boolean(res.hourlyStayConfig.enabled),
              packHours: Number(res.hourlyStayConfig.packHours ?? 3),
              checkInWindowStart: res.hourlyStayConfig.checkInWindowStart || '08:00',
              checkInWindowEnd: res.hourlyStayConfig.checkInWindowEnd || '20:00',
              turnaroundBufferMin: Number(res.hourlyStayConfig.turnaroundBufferMin ?? 30),
              tariffRate: Number(res.hourlyStayConfig.tariffRate ?? 999),
            }
          : DEFAULT_HOURLY_CONFIG,
      );
      setLoadedPropertyId(propId);
    } catch (err) {
      setConfigs([]);
      setHourlyConfig(DEFAULT_HOURLY_CONFIG);
      setError(safeErrorMessage(err, 'Could not load hourly & extra guest settings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activePropertyId) {
      loadData(activePropertyId);
    }
  }, [activePropertyId, loadData]);

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleUpdateConfig = (index, field, value) => {
    setConfigs((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!activePropertyId || loadedPropertyId !== activePropertyId || loading) return;
    setError('');
    const savingHourly = activeTab === 'hourly';

    if (savingHourly && hourlyConfig.checkInWindowStart > hourlyConfig.checkInWindowEnd) {
      setError('Latest check-in time must be at or after earliest check-in time.');
      return;
    }

    setSaving(true);
    try {
      if (savingHourly) {
        await hotelApi.updateHourlyStays(
          {
            enabled: Boolean(hourlyConfig.enabled),
            packHours: Number(hourlyConfig.packHours),
            checkInWindowStart: hourlyConfig.checkInWindowStart,
            checkInWindowEnd: hourlyConfig.checkInWindowEnd,
            turnaroundBufferMin: Number(hourlyConfig.turnaroundBufferMin),
            tariffRate: Number(hourlyConfig.tariffRate),
          },
          activePropertyId,
        );
      } else {
        if (configs.length === 0) {
          setError('Create at least one room category before saving extra guest charges.');
          return;
        }
        await Promise.all(
          configs.map((cfg) =>
            hotelApi.updateExtraPax(
              {
                roomTypeId: cfg.roomTypeId,
                baseOccupancy: Number(cfg.baseOccupancy ?? 2),
                maxOccupancy: Number(cfg.maxOccupancy ?? 3),
                freeChildAgeCutoff: Number(cfg.freeChildAgeCutoff ?? 5),
                extraAdultCharge: Number(cfg.extraAdultCharge ?? 500),
                extraMattressCharge: Number(cfg.extraMattressCharge ?? 300),
                earlyCheckInFee: Number(cfg.earlyCheckInFee ?? 400),
                lateCheckOutFee: Number(cfg.lateCheckOutFee ?? 400),
                feeType: cfg.feeType || 'FLAT',
              },
              activePropertyId,
            ),
          ),
        );
      }
      showNotice(
        savingHourly
          ? 'Hourly stays & day-use settings saved.'
          : 'Extra guest, mattress & early/late check-in fees saved.',
      );
      hotelRealtimeBus.emit(HOTEL_EVENTS.RESTRICTION_CHANGED, {
        action: savingHourly ? 'HOURLY_STAYS_SAVED' : 'EXTRA_PAX_SAVED',
      });
      await loadData(activePropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to save settings.'));
    } finally {
      setSaving(false);
    }
  };

  const sampleCheckout = useMemo(
    () =>
      addMinutesToTime(
        hourlyConfig.checkInWindowStart,
        Number(hourlyConfig.packHours || 3) * 60,
      ),
    [hourlyConfig.checkInWindowStart, hourlyConfig.packHours],
  );

  const sampleNextReady = useMemo(
    () =>
      addMinutesToTime(
        hourlyConfig.checkInWindowStart,
        Number(hourlyConfig.packHours || 3) * 60 +
          Number(hourlyConfig.turnaroundBufferMin || 0),
      ),
    [
      hourlyConfig.checkInWindowStart,
      hourlyConfig.packHours,
      hourlyConfig.turnaroundBufferMin,
    ],
  );

  return (
    <div className="space-y-6 pb-16">
      <form onSubmit={handleSave} className="space-y-6">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <PageBreadcrumbTrail className="text-xs font-medium text-slate-500 mb-2">
              <span>Room Management</span>
              <span>/</span>
              <span className="text-slate-900 font-semibold">
                Hourly Stays &amp; Extra Bed
              </span>
            </PageBreadcrumbTrail>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Hourly Stays &amp; Extra Guest Charges
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Configure 3h / 6h / 12h hourly room packs, turnaround buffer, extra adult/mattress charges, and early/late check-in fees.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!propertyId && properties.length > 1 && (
              <select
                aria-label="Hotel property"
                value={selectedId}
                disabled={saving}
                onChange={(e) => {
                  const val = e.target.value;
                  localStorage.setItem('klyro_selected_hotel_property_id', val);
                  setSelectedId(val);
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-700 focus:outline-none"
              >
                {properties.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => activePropertyId && loadData(activePropertyId)}
              disabled={loading || !activePropertyId}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="submit"
              disabled={
                saving ||
                loading ||
                !activePropertyId ||
                loadedPropertyId !== activePropertyId
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors"
            >
              <Save className="h-3.5 w-3.5" />
              <span>
                {saving
                  ? 'Saving...'
                  : activeTab === 'hourly'
                    ? 'Save Hourly Settings'
                    : 'Save Extra Guest Fees'}
              </span>
            </button>
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
          >
            <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Segmented Tab Switcher */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 w-fit">
          {[
            { id: 'hourly', label: 'Hourly Stays & Day-Use', icon: Clock },
            { id: 'extra-pax', label: 'Extra Bed, Adult & Early/Late Fees', icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                disabled={saving}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-emerald-700" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 rounded-xl border border-slate-200 bg-white p-5 animate-pulse space-y-3"
              >
                <div className="h-5 w-1/2 rounded bg-slate-100" />
                <div className="h-10 rounded bg-slate-100" />
                <div className="h-10 rounded bg-slate-100" />
                <div className="h-10 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : activeTab === 'extra-pax' ? (
          /* TAB 1: EXTRA PAX & BED FEES */
          configs.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
              <BedDouble className="h-8 w-8 text-slate-300 mx-auto" />
              <h2 className="text-base font-bold text-slate-900">
                No Room Categories Found
              </h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Create your room categories (Standard, Deluxe, Suite) first so you can set extra adult, child, mattress, and early check-in fees per category.
              </p>
              <Link
                to="/hotel/room-types"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Go to Room Types &amp; Facilities</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {configs.map((cfg, i) => (
                <div
                  key={cfg.roomTypeId || i}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800">
                          <BedDouble className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {cfg.roomTypeName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Base {cfg.baseOccupancy} · Max {cfg.maxOccupancy} guests
                          </div>
                        </div>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        Flat ₹ / Night
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Base Occupancy
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={cfg.baseOccupancy}
                          onChange={(e) =>
                            handleUpdateConfig(i, 'baseOccupancy', Number(e.target.value))
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Max Occupancy
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={25}
                          value={cfg.maxOccupancy}
                          onChange={(e) =>
                            handleUpdateConfig(i, 'maxOccupancy', Number(e.target.value))
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Free Child Cutoff (Yrs)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={18}
                          value={cfg.freeChildAgeCutoff}
                          onChange={(e) =>
                            handleUpdateConfig(
                              i,
                              'freeChildAgeCutoff',
                              Number(e.target.value),
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Extra Adult Fee (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={cfg.extraAdultCharge}
                          onChange={(e) =>
                            handleUpdateConfig(
                              i,
                              'extraAdultCharge',
                              Number(e.target.value),
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 font-bold text-emerald-800 focus:border-emerald-700 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Extra Mattress (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={cfg.extraMattressCharge}
                          onChange={(e) =>
                            handleUpdateConfig(
                              i,
                              'extraMattressCharge',
                              Number(e.target.value),
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Early Check-In (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={cfg.earlyCheckInFee}
                          onChange={(e) =>
                            handleUpdateConfig(
                              i,
                              'earlyCheckInFee',
                              Number(e.target.value),
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                        />
                      </div>

                      <div className="col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Late Check-Out Fee (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={cfg.lateCheckOutFee}
                          onChange={(e) =>
                            handleUpdateConfig(
                              i,
                              'lateCheckOutFee',
                              Number(e.target.value),
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Applied to bookings &amp; checkout folios</span>
                    <span className="font-semibold text-emerald-700">Active</span>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          /* TAB 2: HOURLY STAYS & DAY-USE PACKS */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <fieldset
              disabled={saving || loading || loadedPropertyId !== activePropertyId}
              className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Hourly Room Booking Configuration
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Allow guests to book short day-use stays in the app and front desk.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hourlyConfig.enabled}
                    onChange={(event) =>
                      setHourlyConfig((prev) => ({
                        ...prev,
                        enabled: event.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-emerald-700"
                  />
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                      hourlyConfig.enabled
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {hourlyConfig.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                </label>
              </div>

              {/* Pack Duration Cards + Custom Hour Number Input */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="hourly-pack-hours" className="block text-xs font-semibold text-slate-700">
                    Stay Duration (Hours)
                  </label>
                  <span className="text-[11px] font-medium text-slate-500">
                    Shown live in the mobile app ({hourlyConfig.packHours}h)
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {[2, 3, 4, 6, 12].map((hrs) => {
                    const selected = Number(hourlyConfig.packHours) === hrs;
                    return (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() =>
                          setHourlyConfig((prev) => ({ ...prev, packHours: hrs }))
                        }
                        className={`rounded-xl border py-2.5 px-2 text-center transition-all ${
                          selected
                            ? 'border-emerald-700 bg-emerald-50/70 ring-1 ring-emerald-700 text-emerald-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-bold">{hrs}h</div>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <input
                    id="hourly-pack-hours"
                    type="number"
                    required
                    min="1"
                    max="24"
                    step="1"
                    value={hourlyConfig.packHours}
                    onChange={(e) =>
                      setHourlyConfig((prev) => ({
                        ...prev,
                        packHours: e.target.value,
                      }))
                    }
                    className="w-28 rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-900 focus:border-emerald-700 focus:outline-none"
                  />
                  <span className="text-xs text-slate-500">
                    Enter any duration from <strong>1 to 24 hours</strong> (updates Customer App &amp; Front Desk immediately).
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label
                    htmlFor="hourly-price"
                    className="block font-semibold text-slate-700 mb-1"
                  >
                    Price per Stay (₹)
                  </label>
                  <input
                    id="hourly-price"
                    type="number"
                    required
                    min="1"
                    max="99999999.99"
                    step="0.01"
                    value={hourlyConfig.tariffRate}
                    onChange={(e) =>
                      setHourlyConfig((prev) => ({
                        ...prev,
                        tariffRate: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-bold text-emerald-800 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="hourly-buffer"
                    className="block font-semibold text-slate-700 mb-1"
                  >
                    Cleaning Buffer Between Bookings (min)
                  </label>
                  <input
                    id="hourly-buffer"
                    type="number"
                    required
                    min="0"
                    max="1440"
                    value={hourlyConfig.turnaroundBufferMin}
                    onChange={(e) =>
                      setHourlyConfig((prev) => ({
                        ...prev,
                        turnaroundBufferMin: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="hourly-start"
                    className="block font-semibold text-slate-700 mb-1"
                  >
                    Earliest Check-in Time
                  </label>
                  <input
                    id="hourly-start"
                    type="time"
                    required
                    value={hourlyConfig.checkInWindowStart}
                    onChange={(e) =>
                      setHourlyConfig((prev) => ({
                        ...prev,
                        checkInWindowStart: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="hourly-end"
                    className="block font-semibold text-slate-700 mb-1"
                  >
                    Latest Check-in Time
                  </label>
                  <input
                    id="hourly-end"
                    type="time"
                    required
                    value={hourlyConfig.checkInWindowEnd}
                    onChange={(e) =>
                      setHourlyConfig((prev) => ({
                        ...prev,
                        checkInWindowEnd: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              </div>
            </fieldset>

            {/* Right: Live Guest & Slot Preview */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Sparkles className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Live Slot &amp; Housekeeping Timeline
                </h3>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Customer App Badge</span>
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    {hourlyConfig.enabled
                      ? `Hourly ${hourlyConfig.packHours}h · ₹${Number(
                          hourlyConfig.tariffRate || 0,
                        ).toLocaleString('en-IN')}+`
                      : 'Hidden (Disabled)'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Check-In Window</span>
                  <span className="font-semibold text-slate-900">
                    {formatTime12(hourlyConfig.checkInWindowStart)} –{' '}
                    {formatTime12(hourlyConfig.checkInWindowEnd)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Example Check-In</span>
                  <span className="font-semibold text-slate-900">
                    {formatTime12(hourlyConfig.checkInWindowStart)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Example Check-Out</span>
                  <span className="font-semibold text-slate-900">{sampleCheckout}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Next Bookable After Cleaning</span>
                  <span className="font-bold text-emerald-800">{sampleNextReady}</span>
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Rooms booked for an hourly slot are automatically blocked for{' '}
                <strong>
                  {hourlyConfig.packHours}h + {hourlyConfig.turnaroundBufferMin}m
                </strong>{' '}
                so front desk &amp; app guests can never double-book the same room.
              </p>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
