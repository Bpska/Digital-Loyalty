import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Phone,
  FileText,
  Save,
  CheckCircle2,
  AlertCircle,
  Layers,
  Globe,
  IndianRupee,
  Clock,
  User,
  ArrowRight,
  BadgeCheck,
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { settingsApi } from '@/modules/settings/api/settingsApi';
import { getSidebarGroupsForCategory, INDUSTRY_PANELS } from '@/config/sidebarConfig';
import NavbarPositionCard from '@/modules/settings/components/NavbarPositionCard';
import { validateBasicPhone, validateTextLength } from '@/shared/utils/validation';

const unwrap = (res) => (res && typeof res === 'object' && 'data' in res && !Array.isArray(res) ? res.data : res);
const cleanTitle = (t = '') => String(t).replace(/^\d+\.\s*/, '').trim();

const inputCls =
  'w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 disabled:bg-slate-50 disabled:text-slate-500';

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-700 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
    </label>
  );
}

export default function BusinessProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { modules } = useMockSessionStore();

  const [tenant, setTenant] = useState(null);
  const [enabledModules, setEnabledModules] = useState({});
  const [branchName, setBranchName] = useState('');
  const [branchPhone, setBranchPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [upiVpa, setUpiVpa] = useState('');
  const [upiPayeeName, setUpiPayeeName] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const branchIdRef = useRef(null);

  const flash = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    (async () => {
      const [t, branches, mods] = await Promise.all([
        settingsApi.getCurrentTenancy(),
        settingsApi.getBranches(),
        settingsApi.getBusinessModules().catch(() => ({})),
      ]);
      setTenant(unwrap(t));
      const m = unwrap(mods);
      setEnabledModules(m && typeof m === 'object' ? m : {});
      const list = unwrap(branches);
      if (Array.isArray(list) && list.length > 0) {
        const primary = list.find((b) => b.isPrimary) ?? list[0];
        branchIdRef.current = primary.id;
        setBranchName(primary.name || '');
        setBranchPhone(primary.phone || '');
        setAddressLine1(primary.addressLine1 || '');
        setCity(primary.city || '');
        setStateName(primary.state || '');
        setPostalCode(primary.postalCode || '');
        const meta = primary.metadata && typeof primary.metadata === 'object' ? primary.metadata : {};
        setUpiVpa(String(meta.upiVpa || meta.upiId || '').trim());
        setUpiPayeeName(String(meta.upiPayeeName || meta.payeeName || '').trim());
      }
    })();
  }, []);

  const category = String(
    tenant?.category || user?.business?.category || user?.businessCategory || localStorage.getItem('klyro_business_category') || 'CAFE'
  ).toUpperCase();
  const panel = INDUSTRY_PANELS[category] || INDUSTRY_PANELS.CAFE;
  const PanelIcon = panel?.icon || Building2;
  const businessName = tenant?.name || user?.business?.name || 'My Business';
  const gstin = tenant?.gstin || user?.business?.gstin || '';

  // All services this application provides for the business, grouped by section
  const serviceGroups = useMemo(() => {
    return getSidebarGroupsForCategory(category, modules)
      .filter((g) => g.id !== 'settings' && g.id !== 'discovery-explore')
      .map((g) => ({
        id: g.id,
        title: cleanTitle(g.title || g.label),
        icon: g.icon,
        items: (g.items || []).map((i) => ({ id: i.id, label: String(i.label).replace(/^[^\p{L}\p{N}]+/u, '').trim(), icon: i.icon, path: i.path })),
      }))
      .filter((g) => g.items.length > 0);
  }, [category, modules]);

  const totalServices = serviceGroups.reduce((n, g) => n + g.items.length, 0);
  const activeModuleKeys = Object.keys(enabledModules).filter((k) => enabledModules[k]);

  const handleSave = async () => {
    if (!branchIdRef.current) return flash('error', 'No branch found — business details cannot be saved yet.');
    if (branchName.trim()) {
      const bnErr = validateTextLength(branchName, 'Store / Branch name', { min: 2, max: 140 });
      if (bnErr) return flash('error', bnErr);
    }
    if (branchPhone.trim()) {
      const phoneErr = validateBasicPhone(branchPhone, 'Store phone', { required: false, allowCountryPrefix: true });
      if (phoneErr) return flash('error', phoneErr);
    }
    if (postalCode.trim() && !/^\d{5,10}$/.test(postalCode.trim())) {
      return flash('error', 'PIN / Postal code must be 5 to 10 numeric digits.');
    }
    const cleanUpiVpa = upiVpa.trim();
    if (cleanUpiVpa && !/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/.test(cleanUpiVpa)) {
      return flash('error', 'Enter a valid UPI ID (VPA), e.g. mycafe@okicici.');
    }
    setSaving(true);
    try {
      const cleanName = branchName.trim();
      await settingsApi.updateBranch(branchIdRef.current, {
        name: cleanName || undefined,
        phone: branchPhone.trim() || undefined,
        addressLine1: addressLine1.trim() || undefined,
        city: city.trim() || undefined,
        state: stateName.trim() || undefined,
        postalCode: postalCode.trim() || undefined,
        metadata: {
          upiVpa: cleanUpiVpa || null,
          upiPayeeName: upiPayeeName.trim() || null,
        },
      });
      if (cleanName.length >= 2) {
        try {
          const { default: httpClient } = await import('@/core/api/httpClient');
          const updatedRes = await httpClient.patch('/tenancy/current', { name: cleanName });
          const updatedTenant = unwrap(updatedRes);
          if (updatedTenant) setTenant(updatedTenant);
          await useAuthStore.getState().fetchCurrentUser?.();
          window.dispatchEvent(
            new CustomEvent('heylane_business_updated', {
              detail: {
                businessCode: updatedTenant?.businessCode || tenant?.businessCode,
                name: updatedTenant?.name || cleanName,
              },
            }),
          );
        } catch (_) {}
      }
      flash('success', 'Business profile updated.');
    } catch (err) {
      flash('error', err?.error?.message || err?.message || 'Could not save business profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="owner-page-container max-w-6xl mx-auto w-full space-y-6 pb-16">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl border text-sm font-semibold flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      {/* Business header */}
      <div className="rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs bg-white">
        <div className="bg-gradient-to-r from-[#012a1d] via-[#023323] to-[#03492f] px-5 sm:px-6 py-6 text-white flex flex-col md:flex-row md:items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
            <PanelIcon className="w-8 h-8 text-emerald-200" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Business Profile</p>
            <h1 className="text-2xl font-black truncate">{businessName}</h1>
            <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
              {(tenant?.businessCode || user?.business?.businessCode) && (
                <span className="px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-100 font-mono">
                  Business ID: {tenant?.businessCode || user?.business?.businessCode} | {tenant?.name || businessName}
                </span>
              )}
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15">{panel?.badge || category}</span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-100 inline-flex items-center gap-1">
                <BadgeCheck className="w-3.5 h-3.5" />
                {tenant?.status || 'ACTIVE'}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15">{totalServices} services enabled</span>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/account/profile')}
              className="h-10 px-4 rounded-lg bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-semibold inline-flex items-center gap-2"
            >
              <User className="w-4 h-4" />
              My Account
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="h-10 px-4 rounded-lg bg-white text-[#023323] hover:bg-emerald-50 text-xs font-bold inline-flex items-center gap-2 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving…' : 'Save Business'}
            </button>
          </div>
        </div>

        {/* Quick facts */}
        <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-slate-100">
          {[
            { icon: Layers, label: 'Industry', value: panel?.shortLabel || category },
            { icon: FileText, label: 'GSTIN', value: gstin || 'Not registered' },
            { icon: IndianRupee, label: 'Currency', value: tenant?.currency || 'INR' },
            { icon: Clock, label: 'Time Zone', value: tenant?.timezone || 'Asia/Kolkata' },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="px-5 py-4 flex items-center gap-3">
              <Icon className="w-4 h-4 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
                <p className="text-sm font-semibold text-slate-800 truncate">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Store details */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center">
            <MapPin className="w-[18px] h-[18px]" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Store Location & Contact</h2>
            <p className="text-xs text-slate-500">Shown on invoices, receipts and your HeyLane page.</p>
          </div>
        </div>
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Store / Branch Name">
            <input className={inputCls} value={branchName} onChange={(e) => setBranchName(e.target.value)} />
          </Field>
          <Field label="Store Phone">
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input className={`${inputCls} pl-9`} value={branchPhone} onChange={(e) => setBranchPhone(e.target.value)} />
            </div>
          </Field>
          <div className="md:col-span-2">
            <Field label="Street Address">
              <input className={inputCls} value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} />
            </Field>
          </div>
          <Field label="City">
            <input className={inputCls} value={city} onChange={(e) => setCity(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="State">
              <input className={inputCls} value={stateName} onChange={(e) => setStateName(e.target.value)} />
            </Field>
            <Field label="PIN Code">
              <input className={inputCls} value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="GSTIN" hint="Contact support to change a registered GSTIN.">
              <input className={`${inputCls} font-mono`} value={gstin || 'Not registered'} disabled />
            </Field>
          </div>
          <Field label="Branch UPI ID (VPA)" hint="Used to generate branch-specific UPI QR codes at POS checkout.">
            <input
              className={`${inputCls} font-mono`}
              placeholder="e.g. yourshop@okaxis"
              value={upiVpa}
              onChange={(e) => setUpiVpa(e.target.value)}
            />
          </Field>
          <Field label="UPI Payee Display Name" hint="Shown in customer's UPI app during scan & pay.">
            <input
              className={inputCls}
              placeholder={businessName}
              value={upiPayeeName}
              onChange={(e) => setUpiPayeeName(e.target.value)}
            />
          </Field>
        </div>
      </section>

      {/* Services provided */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center">
              <Globe className="w-[18px] h-[18px]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Services Provided</h2>
              <p className="text-xs text-slate-500">Everything HeyLane runs for this {panel?.shortLabel || 'business'}.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/settings/modules')}
            className="h-9 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 self-start"
          >
            Manage Modules
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {activeModuleKeys.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">Active modules</span>
              {activeModuleKeys.map((k) => (
                <span key={k} className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold capitalize">
                  {k}
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {serviceGroups.map((group) => {
              const GIcon = group.icon || Layers;
              return (
                <div key={group.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <GIcon className="w-4 h-4 text-emerald-700 shrink-0" />
                      <h3 className="text-[13px] font-bold text-slate-900 truncate">{group.title}</h3>
                    </div>
                    <CountBadge count={group.items.length} className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-500" />
                  </div>
                  <ul className="space-y-1">
                    {group.items.map((item) => {
                      const IIcon = item.icon;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => navigate(item.path)}
                            className="w-full text-left px-2 py-1.5 rounded-md text-xs text-slate-700 hover:bg-white hover:text-emerald-800 flex items-center gap-2"
                          >
                            {IIcon ? <IIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" /> : <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                            <span className="truncate">{item.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Navigation Bar Position (Top / Side) */}
      <NavbarPositionCard />
    </div>
  );
}
