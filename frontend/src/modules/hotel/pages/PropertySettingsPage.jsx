import React, { useState, useEffect } from 'react';
import {
  Building2,
  Clock,
  ShieldCheck,
  Wifi,
  ReceiptIndianRupee,
  Save,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  Star
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import HotelAvailabilityStatus from '@/modules/hotel/components/HotelAvailabilityStatus';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { safeErrorMessage } from '@/core/api/apiError';
import { useAuthStore } from '@/shared/store/authStore';

const EMPTY_HOTEL_PROPERTY = {
  id: '',
  name: '',
  group: '',
  tagline: '',
  starRating: 3,
  gstin: '',
  pan: '',
  hsnSac: '996311',
  address: '',
  phone: '',
  frontDeskPhone: '',
  email: '',
  checkInTime: '14:00',
  checkOutTime: '11:00',
  earlyCheckInFee: '',
  lateCheckOutGraceMinutes: 60,
  wifiSsid: '',
  wifiPassword: '',
  totalRooms: 0,
  floorsCount: 1,
  taxSlabs: [
    { threshold: 'Below ₹1,000/night', gstRate: '0%' },
    { threshold: '₹1,001 to ₹7,500/night', gstRate: '12% (6% CGST + 6% SGST)' },
    { threshold: 'Above ₹7,500/night', gstRate: '18% (9% CGST + 9% SGST)' }
  ]
};

export default function PropertySettingsPage() {
  const [form, setForm] = useState(EMPTY_HOTEL_PROPERTY);
  const [toastMessage, setToastMessage] = useState(null);
  const [properties, setProperties] = useState([]);
  const [propertyId, setPropertyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const staffPanel = useAuthStore(state => state.user?.staffPanel);

  useEffect(() => {
    let active = true;
    hotelApi.getProperties().then(result => {
      if (!active) return;
      const list = Array.isArray(result) ? result : result?.data ?? [];
      const stored = localStorage.getItem('klyro_selected_hotel_property_id');
      setProperties(list);
      setPropertyId(list.find(property => property.id === stored)?.id ?? list[0]?.id ?? null);
      if (!list.length) setLoading(false);
    }).catch(error => {
      if (!active) return;
      setLoadError(safeErrorMessage(error, 'Could not load hotel properties.'));
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!propertyId) return;
    let active = true;
    setLoading(true);
    setLoadError('');
    async function fetchProperty() {
      try {
        const full = await hotelApi.getProperty(propertyId);
        if (!active) return;
        if (!full) throw new Error('Hotel property could not be found.');
        const prev = EMPTY_HOTEL_PROPERTY;
        setForm({
          ...prev,
          name: full.name || prev.name,
          address: full.addressLine1 || prev.address,
          gstin: full.gstin || prev.gstin,
          email: full.contactEmail || prev.email,
          checkInTime: full.checkInTime || prev.checkInTime,
          checkOutTime: full.checkOutTime || prev.checkOutTime,
          group: full.group || prev.group,
          starRating: full.starRating ?? '',
          frontDeskPhone: full.contactPhone || prev.frontDeskPhone,
          earlyCheckInFee: full.earlyCheckInFee || prev.earlyCheckInFee,
          lateCheckOutGraceMinutes: full.lateCheckOutGraceMinutes || prev.lateCheckOutGraceMinutes,
          wifiSsid: full.wifiSsid || prev.wifiSsid,
          wifiPassword: full.wifiPassword || prev.wifiPassword,
          taxSlabs: full.taxSlabs || prev.taxSlabs,
        });
      } catch (err) {
        if (active) setLoadError(safeErrorMessage(err, 'Could not load property settings.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProperty();
    return () => { active = false; };
  }, [propertyId]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (loading || saving || loadError || !propertyId) return;
    setSaveError('');
    setSaving(true);
    try {
      await hotelApi.updateProperty(propertyId, {
        name: form.name.trim(),
        addressLine1: form.address.trim(),
        contactPhone: form.frontDeskPhone.trim() || null,
        contactEmail: form.email.trim() || null,
        gstin: form.gstin.trim() || null,
        starRating: form.starRating === '' ? null : form.starRating,
        checkInTime: form.checkInTime,
        checkOutTime: form.checkOutTime,
      });
      showToast('Property settings saved.');
    } catch (error) {
      setSaveError(safeErrorMessage(error, 'Could not save property settings.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <HotelNavHeader
        title="Property Policies & Hotel Settings"
        subtitle="Manage statutory GSTIN configuration, check-in/out operating schedules, accommodation tax slabs, and keycard credentials."
        actionSlot={
          <div className="flex items-center gap-2">
            {properties.length > 1 && (
              <select aria-label="Hotel property" value={propertyId ?? ''} disabled={saving} onChange={event => {
                setForm(EMPTY_HOTEL_PROPERTY);
                setSaveError('');
                setPropertyId(event.target.value);
                localStorage.setItem('klyro_selected_hotel_property_id', event.target.value);
              }} className="rounded-xl border border-[#3D1C00] bg-[#1A1A1A] px-3 py-2 text-sm text-white">
                {properties.map(property => <option key={property.id} value={property.id}>{property.name}</option>)}
              </select>
            )}
          <button
            type="submit"
            form="hotel-property-settings"
            disabled={loading || saving || Boolean(loadError) || !propertyId}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2 text-xs font-black text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving…' : 'Save Settings'}</span>
          </button>
          </div>
        }
      />

      {loadError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-800">{loadError}</p>}
      {saveError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-800">{saveError}</p>}
      {!loading && !loadError && !propertyId && <p role="status">No hotel property is available.</p>}
      {propertyId && <HotelAvailabilityStatus key={propertyId} propertyId={propertyId} canManage={!staffPanel} detailed />}

      <form id="hotel-property-settings" onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Property Identity & Timings */}
        <div className="lg:col-span-7 space-y-6">
          {/* Identity Card */}
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-4">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building2 className="h-4 w-4 text-teal-600" />
              <span>Property Identity & Hospitality Entity</span>
            </h3>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Property Display Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Hospitality Group / Brand</label>
                  <input
                    type="text"
                    value={form.group}
                    readOnly
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Star Rating</label>
                  <select
                    value={form.starRating}
                    onChange={(e) => setForm({ ...form, starRating: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">Unrated</option>
                    <option value={1}>1 Star</option>
                    <option value={2}>2 Stars</option>
                    <option value={3}>3 Star Boutique</option>
                    <option value={4}>4 Star Luxury Heritage</option>
                    <option value={5}>5 Star Deluxe Resort</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Physical Property Address *</label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Front Desk Phone (+91)</label>
                  <input
                    type="tel"
                    value={form.frontDeskPhone}
                    onChange={(e) => setForm({ ...form, frontDeskPhone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Reservations Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Timings & Policies */}
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-4">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Clock className="h-4 w-4 text-teal-600" />
              <span>Check-in & Check-out Operating Schedules</span>
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Standard Check-in Time</label>
                <input
                  type="time"
                  value={form.checkInTime}
                  onChange={(e) => setForm({ ...form, checkInTime: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Standard Check-out Time</label>
                <input
                  type="time"
                  value={form.checkOutTime}
                  onChange={(e) => setForm({ ...form, checkOutTime: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Late Check-out Grace Window</label>
                <select
                  value={form.lateCheckOutGraceMinutes}
                  disabled
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value={30}>30 Minutes</option>
                  <option value={60}>60 Minutes (Standard)</option>
                  <option value={120}>120 Minutes (VIP Privilege)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Early Check-in Tariff Policy</label>
                <input
                  type="text"
                  value={form.earlyCheckInFee}
                  readOnly
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Statutory GST & Digital Welcome Card */}
        <div className="lg:col-span-5 space-y-6">
          {/* Statutory Tax Configuration */}
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-4">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              <span>Statutory GST & Indian Tax Codes</span>
            </h3>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Hotel GSTIN</label>
                <input
                  type="text"
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none uppercase"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Accommodation SAC Code</label>
                <input
                  type="text"
                  disabled
                  value="SAC 996311 (Hotel & Lodging Services)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-600"
                />
              </div>

              {/* GST Tax Slabs Matrix */}
              <div className="space-y-2 pt-2">
                <div className="text-xs font-bold text-slate-700">Hotel Accommodation GST Slabs</div>
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                  {(form.taxSlabs || []).map((s, idx) => (
                    <div key={idx} className="p-2.5 flex items-center justify-between">
                      <span className="font-semibold text-slate-700">{s.threshold}</span>
                      <span className="font-black text-teal-800">{s.gstRate}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Guest Keycard & Welcome WiFi Slip */}
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-4">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Wifi className="h-4 w-4 text-teal-600" />
              <span>Guest Keycard Welcome WiFi Slip</span>
            </h3>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">High-Speed WiFi SSID</label>
                <input
                  type="text"
                  value={form.wifiSsid}
                  readOnly
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Guest WiFi Password</label>
                <input
                  type="text"
                  value={form.wifiPassword}
                  readOnly
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
