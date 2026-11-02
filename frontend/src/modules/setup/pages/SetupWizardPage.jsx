import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { setupApi } from '@/modules/setup/api/setupApi';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { getCategoryLandingRoute } from '@/config/sidebarConfig';

// GST state codes (first two digits of a GSTIN).
const GST_STATES = [
  ['01', 'Jammu & Kashmir'], ['02', 'Himachal Pradesh'], ['03', 'Punjab'], ['04', 'Chandigarh'],
  ['05', 'Uttarakhand'], ['06', 'Haryana'], ['07', 'Delhi'], ['08', 'Rajasthan'],
  ['09', 'Uttar Pradesh'], ['10', 'Bihar'], ['11', 'Sikkim'], ['12', 'Arunachal Pradesh'],
  ['13', 'Nagaland'], ['14', 'Manipur'], ['15', 'Mizoram'], ['16', 'Tripura'],
  ['17', 'Meghalaya'], ['18', 'Assam'], ['19', 'West Bengal'], ['20', 'Jharkhand'],
  ['21', 'Odisha'], ['22', 'Chhattisgarh'], ['23', 'Madhya Pradesh'], ['24', 'Gujarat'],
  ['26', 'Dadra & Nagar Haveli and Daman & Diu'], ['27', 'Maharashtra'], ['29', 'Karnataka'],
  ['30', 'Goa'], ['31', 'Lakshadweep'], ['32', 'Kerala'], ['33', 'Tamil Nadu'],
  ['34', 'Puducherry'], ['35', 'Andaman & Nicobar Islands'], ['36', 'Telangana'],
  ['37', 'Andhra Pradesh'], ['38', 'Ladakh'],
];

const REGISTRATIONS = [
  ['REGULAR', 'GST registered (regular)'],
  ['COMPOSITION', 'GST registered (composition scheme)'],
  ['UNREGISTERED', 'Not registered for GST'],
];

const GSTIN_PATTERN = /^[0-9A-Z]{15}$/;

const inputClass = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600';
const labelClass = 'block text-sm font-medium text-slate-700';

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
      {error && <span role="alert" className="mt-1 block text-sm text-rose-700">{error}</span>}
    </label>
  );
}

const errorMessage = (error) =>
  error?.response?.data?.error?.message || error?.message || 'Could not save setup. Please try again.';

export default function SetupWizardPage() {
  const navigate = useNavigate();
  const loadBranches = useMockSessionStore((state) => state.loadBranches);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [form, setForm] = useState({
    branchName: 'Main Branch',
    phone: '',
    addressLine1: '',
    city: '',
    postalCode: '',
    stateCode: '',
    registration: 'UNREGISTERED',
    gstin: '',
    tableCount: '10',
    tableArea: 'Main Hall',
    tableCapacity: '4',
  });

  const pack = status?.business?.pack;
  const isFoodService = pack === 'RESTAURANT' || pack === 'CAFE';
  const stateName = useMemo(() => GST_STATES.find(([code]) => code === form.stateCode)?.[1] ?? '', [form.stateCode]);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // Creates any missing branch, stock location and billing terminal (safe to repeat),
        // so businesses registered before auto-setup existed can finish too.
        const result = await setupApi.ensureDefaults();
        if (!active) return;
        setStatus(result);
        const branch = result.branch;
        setForm((current) => ({
          ...current,
          branchName: branch?.name || current.branchName,
          phone: branch?.phone || current.phone,
          addressLine1: branch?.addressLine1 || current.addressLine1,
          city: branch?.city || current.city,
          postalCode: branch?.postalCode || current.postalCode,
          stateCode: result.taxProfile?.stateCode || current.stateCode,
          registration: result.taxProfile?.registration || current.registration,
          gstin: result.taxProfile?.gstin || current.gstin,
        }));
      } catch (error) {
        if (active) setLoadError(errorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const validate = () => {
    const next = {};
    if (form.branchName.trim().length < 2) next.branchName = 'Enter a branch name';
    if (form.addressLine1.trim().length < 2) next.addressLine1 = 'Enter the street address';
    if (form.city.trim().length < 2) next.city = 'Enter the city';
    if (!/^\d{6}$/.test(form.postalCode.trim())) next.postalCode = 'Enter a 6-digit PIN code';
    if (form.phone && !/^\+?\d{8,15}$/.test(form.phone.trim())) next.phone = 'Enter digits only, with an optional leading +';
    if (!form.stateCode) next.stateCode = 'Select your state';
    if (form.registration !== 'UNREGISTERED') {
      const gstin = form.gstin.trim().toUpperCase();
      if (!GSTIN_PATTERN.test(gstin)) next.gstin = 'GSTIN must be 15 letters and digits';
      else if (form.stateCode && gstin.slice(0, 2) !== form.stateCode) next.gstin = `GSTIN must start with ${form.stateCode} for ${stateName}`;
    }
    if (isFoodService) {
      const count = Number(form.tableCount);
      if (!Number.isInteger(count) || count < 1 || count > 200) next.tableCount = 'Enter 1 to 200 tables';
      const capacity = Number(form.tableCapacity);
      if (!Number.isInteger(capacity) || capacity < 1 || capacity > 50) next.tableCapacity = 'Enter 1 to 50 seats';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        branch: {
          name: form.branchName.trim(),
          addressLine1: form.addressLine1.trim(),
          city: form.city.trim(),
          state: stateName,
          postalCode: form.postalCode.trim(),
          ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        },
        tax: {
          stateCode: form.stateCode,
          registration: form.registration,
          ...(form.registration !== 'UNREGISTERED' ? { gstin: form.gstin.trim().toUpperCase() } : {}),
        },
        ...(isFoodService
          ? { tables: { count: Number(form.tableCount), area: form.tableArea.trim() || 'Main Hall', capacity: Number(form.tableCapacity) } }
          : {}),
      };
      const result = await setupApi.complete(payload);
      await loadBranches?.();
      navigate(getCategoryLandingRoute(result?.business?.category || status?.business?.category), { replace: true });
    } catch (error) {
      setSubmitError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-slate-50 text-slate-600">Preparing your workspace…</main>;
  }

  if (loadError) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <div role="alert" className="max-w-md rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
          <h1 className="text-lg font-semibold">Could not start setup</h1>
          <p className="mt-2 text-sm">{loadError}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-4 rounded-lg bg-rose-700 px-4 py-2 text-sm font-medium text-white">Try again</button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-2xl space-y-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <header>
          <p className="text-sm font-medium text-teal-700">Step 1 of 1 · About 2 minutes</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Set up {status?.business?.name || 'your business'}</h1>
          <p className="mt-2 text-sm text-slate-600">
            We need your location and GST details before billing can start. Your counter and stock location are already created.
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Your branch</h2>
          <Field label="Branch name" error={errors.branchName}>
            <input className={inputClass} value={form.branchName} onChange={set('branchName')} autoComplete="organization" />
          </Field>
          <Field label="Street address" error={errors.addressLine1}>
            <input className={inputClass} value={form.addressLine1} onChange={set('addressLine1')} autoComplete="street-address" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City" error={errors.city}>
              <input className={inputClass} value={form.city} onChange={set('city')} autoComplete="address-level2" />
            </Field>
            <Field label="PIN code" error={errors.postalCode}>
              <input className={inputClass} value={form.postalCode} onChange={set('postalCode')} inputMode="numeric" maxLength={6} autoComplete="postal-code" />
            </Field>
          </div>
          <Field label="Branch phone (optional)" error={errors.phone}>
            <input className={inputClass} value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" placeholder="+919876543210" />
          </Field>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">GST</h2>
          <Field label="State" error={errors.stateCode}>
            <select className={inputClass} value={form.stateCode} onChange={set('stateCode')}>
              <option value="">Select state…</option>
              {GST_STATES.map(([code, name]) => <option key={code} value={code}>{name} ({code})</option>)}
            </select>
          </Field>
          <Field label="GST registration">
            <select className={inputClass} value={form.registration} onChange={set('registration')}>
              {REGISTRATIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          {form.registration !== 'UNREGISTERED' && (
            <Field label="GSTIN" error={errors.gstin}>
              <input className={`${inputClass} uppercase`} value={form.gstin} onChange={set('gstin')} maxLength={15} placeholder="21ABCDE1234F1Z5" />
            </Field>
          )}
        </section>

        {isFoodService && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Dining tables</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Number of tables" error={errors.tableCount}>
                <input className={inputClass} value={form.tableCount} onChange={set('tableCount')} inputMode="numeric" />
              </Field>
              <Field label="Seats per table" error={errors.tableCapacity}>
                <input className={inputClass} value={form.tableCapacity} onChange={set('tableCapacity')} inputMode="numeric" />
              </Field>
              <Field label="Area name">
                <input className={inputClass} value={form.tableArea} onChange={set('tableArea')} />
              </Field>
            </div>
            <p className="text-sm text-slate-500">Tables T1, T2, … are created for you. You can rename or add more later.</p>
          </section>
        )}

        {submitError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{submitError}</p>}

        <button type="submit" disabled={saving} className="w-full rounded-xl bg-teal-700 px-4 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
          {saving ? 'Saving…' : 'Save and start using the panel'}
        </button>
      </form>
    </main>
  );
}
