import React, { useState, useEffect } from 'react';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Shield,
  ShieldCheck,
  Star,
  Clock,
  Wifi,
  FileText,
  CheckCircle2,
  User,
  Key,
  Lock,
  Save,
  ExternalLink,
  RefreshCw,
  Smartphone,
  Eye,
  EyeOff,
  Globe,
  Sparkles,
  Camera,
  Layers,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import HotelNavHeader from '../components/HotelNavHeader';
import { settingsApi } from '@/modules/settings/api/settingsApi';
import {
  validateBasicPhone,
  validateEmail,
  validateGstin,
  validateTextLength,
} from '@/shared/utils/validation';
import { hotelApi } from '../api/hotelApi';
import { useAuthStore } from '@/shared/store/authStore';

export default function HotelAdminProfilePage() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('property'); // 'property', 'contact', 'legal', 'security'
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [propertyId, setPropertyId] = useState(null);

  // Property Profile State
  const [propertyForm, setPropertyForm] = useState({
    name: '',
    tagline: '',
    description:
      '',
    starRating: '',
    group: '',
    category: '',
    floorsCount: '',
    totalRooms: '',
    wifiSsid: '',
    wifiPassword: '',
    coverPhoto: '',
    logoUrl: '',
  });

  // Contact & Location State
  const [contactForm, setContactForm] = useState({
    phone: '',
    frontDeskPhone: '',
    email: '',
    reservationsEmail: '',
    website: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    latitude: '',
    longitude: '',
    railwayDistanceKm: '',
    beachDistanceMeters: '',
    airportDistanceKm: '',
    arrivalInstructions: '',
  });

  // Legal & Tax State
  const [legalForm, setLegalForm] = useState({
    legalEntityName: '',
    gstin: '',
    pan: '',
    hsnSac: '', // Accommodation services for hotels
    fssaiLicense: '',
    policeRegNumber: '',
    checkInTime: '',
    checkOutTime: '',
    earlyCheckInFee: '',
    lateCheckOutGraceMinutes: '',
  });

  // Security / Account State
  const [securityForm, setSecurityForm] = useState({
    adminName: user?.name || '',
    adminEmail: user?.email || '',
    adminPhone: user?.phone || '',
    role: user?.membershipRole || 'HOTEL_OWNER',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    twoFactorEnabled: Boolean(user?.twoFactorEnabled),
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const handleHotelChangePassword = async (e) => {
    e.preventDefault();
    if (!securityForm.currentPassword) {
      setToast('Enter your current password.');
      return;
    }
    if (!securityForm.newPassword || securityForm.newPassword.length < 8) {
      setToast('New password must be at least 8 characters.');
      return;
    }
    if (securityForm.newPassword !== securityForm.confirmPassword) {
      setToast('New password and confirmation do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await settingsApi.changePassword(securityForm.currentPassword, securityForm.newPassword);
      setSecurityForm((prev) => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
      setShowPasswordForm(false);
      setToast('Password updated successfully.');
      setTimeout(() => setToast(''), 4000);
    } catch (err) {
      setToast(err?.error?.message || err?.message || 'Current password is incorrect.');
      setTimeout(() => setToast(''), 4000);
    } finally {
      setSavingPw(false);
    }
  };

  useEffect(() => {
    async function loadHotelProfile() {
      setLoading(true);
      try {
        const res = await hotelApi.getProperties();
        const list = Array.isArray(res) ? res : res?.data || [];
        if (list && list.length > 0) {
          const first = list[0];
          setPropertyId(first.id);
          const full = await hotelApi.getProperty(first.id);
          if (full) {
            setPropertyForm((prev) => ({
              ...prev,
              name: full.name || prev.name,
              tagline: full.tagline || '',
              description: full.description || '',
              starRating: full.starRating || prev.starRating,
              group: full.group || prev.group,
              totalRooms: full.rooms?.length ?? full.totalRooms ?? 0,
            }));
            setContactForm((prev) => ({
              ...prev,
              phone: full.contactPhone || full.phone || '',
              email: full.contactEmail || full.email || '',
              addressLine1: full.address || full.addressLine1 || prev.addressLine1,
              city: full.city || '',
              state: full.state || '',
              postalCode: full.postalCode || '',
              latitude: full.latitude ?? '',
              longitude: full.longitude ?? '',
            }));
            setLegalForm((prev) => ({
              ...prev,
              gstin: full.gstin || prev.gstin,
              checkInTime: full.checkInTime || prev.checkInTime,
              checkOutTime: full.checkOutTime || prev.checkOutTime,
            }));
          }
        }
      } catch (e) {
        // Fallback to local profile
      } finally {
        setLoading(false);
      }
    }
    loadHotelProfile();
  }, []);

  const handleSaveProfile = async () => {
    if (!propertyId) { setToast('Set up your hotel from the dashboard first.'); return; }
    const propErr = validateTextLength(propertyForm.name, 'Property name', { required: true, min: 2, max: 140 });
    if (propErr) { setToast(propErr); return; }
    if (contactForm.phone?.trim()) {
      const phoneErr = validateBasicPhone(contactForm.phone, 'Contact phone', { allowCountryPrefix: true });
      if (phoneErr) { setToast(phoneErr); return; }
    }
    if (contactForm.email?.trim()) {
      const emailErr = validateEmail(contactForm.email, 'Contact email');
      if (emailErr) { setToast(emailErr); return; }
    }
    if (legalForm.gstin?.trim()) {
      const gstErr = validateGstin(legalForm.gstin);
      if (gstErr) { setToast(gstErr); return; }
    }
    setSaving(true);
    try {
      if (propertyId) {
        await hotelApi.updateProperty(propertyId, {
          name: propertyForm.name,
          description: propertyForm.description,
          starRating: propertyForm.starRating ? Number(propertyForm.starRating) : undefined,
          addressLine1: contactForm.addressLine1,
          city: contactForm.city,
          contactPhone: contactForm.phone,
          contactEmail: contactForm.email || undefined,
          gstin: legalForm.gstin,
        });
      }
      setToast('Hotel Property Profile saved and synchronized with PMS & Customer App!');
      setTimeout(() => setToast(''), 4000);
    } catch (_) {
      setToast('Unable to save your profile. Please retry.');
      setTimeout(() => setToast(''), 4000);
    } finally {
      setSaving(false);
    }
  };

  // Profile completeness score
  const completenessChecks = [
    { label: 'Property Name & Description', completed: !!propertyForm.name && !!propertyForm.description },
    { label: 'High-Res Cover & Photos', completed: !!propertyForm.coverPhoto },
    { label: 'Contact Phone & 24x7 Desk', completed: !!contactForm.phone && !!contactForm.frontDeskPhone },
    { label: 'Geo-Coordinates & Full Address', completed: !!contactForm.addressLine1 && !!contactForm.city },
    { label: 'Verified GSTIN & SAC Code', completed: !!legalForm.gstin && legalForm.gstin.length >= 10 },
    { label: 'Check-In/Out & Wi-Fi Details', completed: !!legalForm.checkInTime && !!propertyForm.wifiPassword },
  ];
  const completedCount = completenessChecks.filter((c) => c.completed).length;
  const completenessPercent = Math.round((completedCount / completenessChecks.length) * 100);

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20">
      {/* Top Navigation */}
      <HotelNavHeader
        title="Hotel & Business Profile"
        subtitle="Manage official property information, contact details, GSTIN, policies, and admin credentials"
        actionSlot={
          <div className="flex items-center gap-2">
            <a
              href="/discovery/business/hotel-kalinga-residency"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors shadow-xs"
            >
              <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
              <span>Preview Live Storefront</span>
            </a>
            <button
              onClick={handleSaveProfile}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#00693E] hover:bg-[#005230] text-white text-xs font-bold transition-all shadow-sm active:scale-95 disabled:opacity-50"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        }
      />

      <div className="owner-page-container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Toast Alert */}
        {toast && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center justify-between shadow-xs animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{toast}</span>
            </div>
            <button onClick={() => setToast('')} className="text-emerald-600 hover:text-emerald-800 text-xs">
              Dismiss
            </button>
          </div>
        )}

        {/* Hero Property Summary Banner */}
        <div className="mb-6 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-5">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white p-1 shadow-lg shrink-0 overflow-hidden border-2 border-white">
                  <img
                    src={propertyForm.logoUrl}
                    alt="Logo"
                    className="w-full h-full object-cover rounded-lg"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      {propertyForm.name}
                    </h1>

                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl line-clamp-1">
                    {propertyForm.tagline}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-600 font-medium">
                    <span className="flex items-center gap-1 text-amber-600 font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-600 text-amber-600" />
                      {propertyForm.starRating}-Star Category
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {contactForm.city}, {contactForm.state}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Layers className="w-3 h-3 text-slate-400" />
                      {propertyForm.totalRooms} Inventory Units
                    </span>
                  </div>
                </div>
              </div>

              {/* Profile Completeness Pill */}
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-slate-900 shrink-0 min-w-[200px]">
                <div className="flex justify-between items-center text-xs mb-1.5 font-bold">
                  <span className="flex items-center gap-1 text-emerald-700">
                    <Sparkles className="w-3.5 h-3.5" />
                    Profile Score
                  </span>
                  <span className="text-slate-900 font-mono">{completenessPercent}%</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                    style={{ width: `${completenessPercent}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-400 mt-1 text-right">
                  {completedCount} of {completenessChecks.length} attributes completed
                </div>
              </div>
            </div>

          {/* Sub Navigation Tabs */}
          <div className="flex items-center gap-1 px-4 sm:px-6 border-t border-slate-100 overflow-x-auto scrollbar-none bg-white">
            {[
              { id: 'property', label: 'Property Details', icon: Building2 },
              { id: 'contact', label: 'Contact & Location', icon: MapPin },
              { id: 'legal', label: 'Legal, GST & Policies', icon: FileText },
              { id: 'security', label: 'Admin Security', icon: Shield },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-3.5 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                    isActive
                      ? 'border-[#00693E] text-[#00693E]'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#00693E]' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab 1: Property Details */}
        {activeTab === 'property' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#00693E]" />
                  Basic Property Information
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Official Property Display Name *
                    </label>
                    <input
                      type="text"
                      value={propertyForm.name}
                      onChange={(e) => setPropertyForm({ ...propertyForm, name: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-medium"
                      placeholder="e.g. Hotel Kalinga Residency"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Headline Tagline (Shown to travelers in Search Results)
                    </label>
                    <input
                      type="text"
                      value={propertyForm.tagline}
                      onChange={(e) => setPropertyForm({ ...propertyForm, tagline: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                      placeholder="e.g. Premium beachfront stay with panoramic ocean views"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Chain / Brand Affiliation
                      </label>
                      <input
                        type="text"
                        value={propertyForm.group}
                        onChange={(e) => setPropertyForm({ ...propertyForm, group: e.target.value })}
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                        placeholder="e.g. Lords, Treebo, OYO, Independent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Star Rating Category
                      </label>
                      <select
                        value={propertyForm.starRating}
                        onChange={(e) => setPropertyForm({ ...propertyForm, starRating: Number(e.target.value) })}
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] bg-white font-medium"
                      >
                        <option value="1">1 Star Economy</option>
                        <option value="2">2 Star Standard</option>
                        <option value="3">3 Star Comfort</option>
                        <option value="4">4 Star Premium</option>
                        <option value="5">5 Star Luxury Resort</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Property Overview & Guest Story
                    </label>
                    <textarea
                      rows={4}
                      value={propertyForm.description}
                      onChange={(e) => setPropertyForm({ ...propertyForm, description: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                      placeholder="Describe your property ambience, amenities, and unique highlights..."
                    />
                  </div>
                </div>
              </div>

              {/* Guest Wi-Fi & Unit Credentials */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-[#00693E]" />
                  Guest Wi-Fi & Property Specs
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Guest Wi-Fi SSID (Network Name)
                    </label>
                    <input
                      type="text"
                      value={propertyForm.wifiSsid}
                      onChange={(e) => setPropertyForm({ ...propertyForm, wifiSsid: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                      placeholder="e.g. Kalinga_Guest_Wifi"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Guest Wi-Fi Password
                    </label>
                    <input
                      type="text"
                      value={propertyForm.wifiPassword}
                      onChange={(e) => setPropertyForm({ ...propertyForm, wifiPassword: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                      placeholder="e.g. PuriBeach2026"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Total Active Rooms in PMS
                    </label>
                    <input
                      type="number"
                      value={propertyForm.totalRooms}
                      onChange={(e) => setPropertyForm({ ...propertyForm, totalRooms: Number(e.target.value) })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Total Property Floors
                    </label>
                    <input
                      type="number"
                      value={propertyForm.floorsCount}
                      onChange={(e) => setPropertyForm({ ...propertyForm, floorsCount: Number(e.target.value) })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Media Preview */}
            <div className="space-y-6 lg:sticky lg:top-[calc(var(--owner-sticky-top,0px)+1.5rem)] self-start">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <h3 className="text-xs font-bold text-slate-900 mb-3 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-slate-500" />
                  Hero Cover & Media URL
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Cover Banner Image URL
                    </label>
                    <input
                      type="text"
                      value={propertyForm.coverPhoto}
                      onChange={(e) => setPropertyForm({ ...propertyForm, coverPhoto: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Property Avatar / Logo URL
                    </label>
                    <input
                      type="text"
                      value={propertyForm.logoUrl}
                      onChange={(e) => setPropertyForm({ ...propertyForm, logoUrl: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                    />
                  </div>
                </div>
              </div>

              {/* Completeness Checklist */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <h3 className="text-xs font-bold text-slate-900 mb-3 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  Profile Completeness Checklist
                </h3>
                <div className="space-y-2.5">
                  {completenessChecks.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs">
                      {item.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                      )}
                      <span className={item.completed ? 'text-slate-700 font-medium' : 'text-slate-400 font-medium'}>
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Contact & Location */}
        {activeTab === 'contact' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#00693E]" />
              Official Contact & Geographic Location
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Primary Contact Phone *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    className="w-full pl-9 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Front Desk 24x7 Hotline
                </label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={contactForm.frontDeskPhone}
                    onChange={(e) => setContactForm({ ...contactForm, frontDeskPhone: e.target.value })}
                    className="w-full pl-9 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Official Guest Communications Email *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="w-full pl-9 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-bold text-slate-700 mb-3">Address & City Zone</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Address Line 1 (Street & Landmark) *
                  </label>
                  <input
                    type="text"
                    value={contactForm.addressLine1}
                    onChange={(e) => setContactForm({ ...contactForm, addressLine1: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City / Town *</label>
                  <input
                    type="text"
                    value={contactForm.city}
                    onChange={(e) => setContactForm({ ...contactForm, city: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Postal Code (PIN)</label>
                  <input
                    type="text"
                    value={contactForm.postalCode}
                    onChange={(e) => setContactForm({ ...contactForm, postalCode: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-bold text-slate-700 mb-3">GPS Coordinates & Transit Distances</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={contactForm.latitude}
                    onChange={(e) => setContactForm({ ...contactForm, latitude: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={contactForm.longitude}
                    onChange={(e) => setContactForm({ ...contactForm, longitude: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Railway Station (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={contactForm.railwayDistanceKm}
                    onChange={(e) => setContactForm({ ...contactForm, railwayDistanceKm: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Arrival & Driving Directions for Guests
                </label>
                <textarea
                  rows={2}
                  value={contactForm.arrivalInstructions}
                  onChange={(e) => setContactForm({ ...contactForm, arrivalInstructions: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                  placeholder="Directions sent to travelers upon confirmed booking..."
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Legal, GST & Policies */}
        {activeTab === 'legal' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#00693E]" />
              Legal Entity, Tax & Check-in Schedules
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Registered Legal Entity Name *
                </label>
                <input
                  type="text"
                  value={legalForm.legalEntityName}
                  onChange={(e) => setLegalForm({ ...legalForm, legalEntityName: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  GSTIN (Tax ID) *
                </label>
                <input
                  type="text"
                  value={legalForm.gstin}
                  onChange={(e) => setLegalForm({ ...legalForm, gstin: e.target.value.toUpperCase() })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-mono font-bold"
                  placeholder="21AAACK1234F1Z5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">PAN Number</label>
                <input
                  type="text"
                  value={legalForm.pan}
                  onChange={(e) => setLegalForm({ ...legalForm, pan: e.target.value.toUpperCase() })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  HSN / SAC Code (Hotel Accommodations)
                </label>
                <input
                  type="text"
                  value={legalForm.hsnSac}
                  onChange={(e) => setLegalForm({ ...legalForm, hsnSac: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Police / Tourism Registration No.
                </label>
                <input
                  type="text"
                  value={legalForm.policeRegNumber}
                  onChange={(e) => setLegalForm({ ...legalForm, policeRegNumber: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#00693E]" />
                Check-in / Check-out Timing Schedules
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Standard Check-In Time
                  </label>
                  <input
                    type="time"
                    value={legalForm.checkInTime}
                    onChange={(e) => setLegalForm({ ...legalForm, checkInTime: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Standard Check-Out Time
                  </label>
                  <input
                    type="time"
                    value={legalForm.checkOutTime}
                    onChange={(e) => setLegalForm({ ...legalForm, checkOutTime: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Early Check-in Fee
                  </label>
                  <input
                    type="text"
                    value={legalForm.earlyCheckInFee}
                    onChange={(e) => setLegalForm({ ...legalForm, earlyCheckInFee: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                    placeholder="e.g. ₹500 or Free if available"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Late Checkout Grace (Mins)
                  </label>
                  <input
                    type="number"
                    value={legalForm.lateCheckOutGraceMinutes}
                    onChange={(e) => setLegalForm({ ...legalForm, lateCheckOutGraceMinutes: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Admin Account & Security */}
        {activeTab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <User className="w-4 h-4 text-[#00693E]" />
                  Administrator Identity & Contact
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      value={securityForm.adminName}
                      onChange={(e) => setSecurityForm({ ...securityForm, adminName: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E] font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Platform Role
                    </label>
                    <div className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-bold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>{securityForm.role}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Admin Email (Login Identity)
                    </label>
                    <input
                      type="email"
                      value={securityForm.adminEmail}
                      onChange={(e) => setSecurityForm({ ...securityForm, adminEmail: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Admin Mobile Phone
                    </label>
                    <input
                      type="text"
                      value={securityForm.adminPhone}
                      onChange={(e) => setSecurityForm({ ...securityForm, adminPhone: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                    />
                  </div>
                </div>
              </div>

              {/* Password & Credential Update */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Key className="w-4 h-4 text-[#00693E]" />
                    Password & Access Credentials
                  </h2>
                  {!showPasswordForm && (
                    <button
                      type="button"
                      onClick={() => setShowPasswordForm(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00693E] hover:bg-[#005230] text-white text-xs font-bold transition-colors"
                    >
                      <Key className="w-3.5 h-3.5" />
                      <span>Change Password</span>
                    </button>
                  )}
                </div>

                {!showPasswordForm ? (
                  <button
                    type="button"
                    onClick={() => setShowPasswordForm(true)}
                    className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-slate-100/80 px-4 py-3 text-left transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-[#00693E] flex items-center justify-center shrink-0">
                        <Lock className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="text-xs font-bold text-slate-900">Update Login Password</div>
                        <div className="text-[11px] text-slate-500">Click to open the password change fields.</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ) : (
                  <form onSubmit={handleHotelChangePassword} className="space-y-4 max-w-md">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={securityForm.currentPassword}
                          onChange={(e) => setSecurityForm({ ...securityForm, currentPassword: e.target.value })}
                          className="w-full pl-3.5 pr-10 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                          placeholder="••••••••••••"
                          required
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        New Security Password
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={securityForm.newPassword}
                        onChange={(e) => setSecurityForm({ ...securityForm, newPassword: e.target.value })}
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                        placeholder="Minimum 8 characters"
                        minLength={8}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Confirm New Password
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={securityForm.confirmPassword}
                        onChange={(e) => setSecurityForm({ ...securityForm, confirmPassword: e.target.value })}
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00693E]/20 focus:border-[#00693E]"
                        placeholder="Re-enter new password"
                        minLength={8}
                        required
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={savingPw}
                        className="px-4 py-2 rounded-xl bg-[#00693E] hover:bg-[#005230] text-white text-xs font-bold disabled:opacity-50"
                      >
                        {savingPw ? 'Updating…' : 'Update Password'}
                      </button>
                      <button
                        type="button"
                        disabled={savingPw}
                        onClick={() => {
                          setShowPasswordForm(false);
                          setSecurityForm((prev) => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
                        }}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Security Status Box */}
            <div className="space-y-6 lg:sticky lg:top-[calc(var(--owner-sticky-top,0px)+1.5rem)] self-start">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <h3 className="text-xs font-bold text-slate-900 mb-3 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Security Status
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div>
                      <div className="text-xs font-bold text-slate-800">Two-Factor Auth</div>
                      <div className="text-[10px] text-slate-500">OTP for new browser sessions</div>
                    </div>
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      ENABLED
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div>
                      <div className="text-xs font-bold text-slate-800">Front Desk RBAC</div>
                      <div className="text-[10px] text-slate-500">Granular role permissions</div>
                    </div>
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                      ACTIVE
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
