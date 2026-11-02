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
import { hotelApi } from '@/modules/hotel/api/hotelApi';

const EMPTY_HOTEL_PROPERTY = {
  id: '',
  name: '',
  group: '',
  tagline: '',
  starRating: 3,
  gstin: '',
  pan: '',
  hsnSac: '',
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
  taxSlabs: []
};

export default function PropertySettingsPage() {
  const [form, setForm] = useState(EMPTY_HOTEL_PROPERTY);
  const [toastMessage, setToastMessage] = useState(null);
  const [propertyId, setPropertyId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProperty() {
      try {
        const res = await hotelApi.getProperties();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list && list.length > 0) {
          setPropertyId(list[0].id);
          const full = await hotelApi.getProperty(list[0].id);
          if (full) {
            setForm((prev) => ({
              ...prev,
              name: full.name || prev.name,
              address: full.address || prev.address,
              gstin: full.gstin || prev.gstin,
              phone: full.phone || prev.phone,
              email: full.email || prev.email,
              checkInTime: full.checkInTime || prev.checkInTime,
              checkOutTime: full.checkOutTime || prev.checkOutTime,
              group: full.group || prev.group || '',
              starRating: full.starRating || prev.starRating || 4,
              frontDeskPhone: full.frontDeskPhone || full.phone || prev.frontDeskPhone || '',
              earlyCheckInFee: full.earlyCheckInFee || prev.earlyCheckInFee || '',
              lateCheckOutGraceMinutes: full.lateCheckOutGraceMinutes || prev.lateCheckOutGraceMinutes || 60,
              wifiSsid: full.wifiSsid || prev.wifiSsid || '',
              wifiPassword: full.wifiPassword || prev.wifiPassword || '',
              taxSlabs: full.taxSlabs || prev.taxSlabs || EMPTY_HOTEL_PROPERTY.taxSlabs
            }));
          }
        }
      } catch (err) {
        console.warn('Failed to load property:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchProperty();
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!propertyId) {
      showToast('Select a property before saving.');
      return;
    }
    try {
      await hotelApi.updateProperty(propertyId, {
        name: form.name,
        starRating: Number(form.starRating),
        gstin: form.gstin,
        checkInTime: form.checkInTime,
        checkOutTime: form.checkOutTime,
        contactPhone: form.phone,
        contactEmail: form.email,
      });
      showToast('Supported property settings saved.');
    } catch (error) {
      showToast(error?.message || 'Could not save property settings.');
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
          <button
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2 text-xs font-black text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
          >
            <Save className="h-4 w-4" />
            <span>Save Settings</span>
          </button>
        }
      />

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
                    onChange={(e) => setForm({ ...form, group: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Star Rating</label>
                  <select
                    value={form.starRating}
                    onChange={(e) => setForm({ ...form, starRating: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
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
                  onChange={(e) => setForm({ ...form, lateCheckOutGraceMinutes: Number(e.target.value) })}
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
                  onChange={(e) => setForm({ ...form, earlyCheckInFee: e.target.value })}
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
                <label className="text-xs font-bold text-slate-700">Hotel GSTIN (Odisha State 21) *</label>
                <input
                  type="text"
                  required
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
                  onChange={(e) => setForm({ ...form, wifiSsid: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Guest WiFi Password</label>
                <input
                  type="text"
                  value={form.wifiPassword}
                  onChange={(e) => setForm({ ...form, wifiPassword: e.target.value })}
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
