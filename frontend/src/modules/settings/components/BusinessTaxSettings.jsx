import React, { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { CheckCircle2, Percent, ReceiptIndianRupee as Receipt, Loader2 } from 'lucide-react';
import { httpClient, safeErrorMessage } from '@/core/api/httpClient';
import { GST_STATES } from '../utils/gstStates';
import { isFoodDiningCategory, isHotelStayCategory } from '@/shared/utils/businessPanel';

const fieldClass = 'mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100';
const initial = { registration: 'UNREGISTERED', gstin: '', stateCode: '', defaultGstRate: 0, priceIncludesTax: false };
// General GST rules for cafes and restaurants, in plain words. Review when the GST Council changes rates.
const CAFE_GST_RULES = [
  ['When must you register?', 'Once yearly turnover crosses ₹20 lakh (₹10 lakh in some special category states). You may register earlier by choice.'],
  ['Regular GST rate', 'Most cafes charge 5% (CGST 2.5% + SGST 2.5%) with no input tax credit. Restaurants in "specified premises", mainly hotels with rooms above ₹7,500 a night, charge 18% with credit.'],
  ['Composition scheme', 'For turnover up to ₹1.5 crore (lower in some states). You pay 5% from your own earnings, cannot add GST to the bill, and must issue a bill of supply marked "composition taxable person, not eligible to collect tax on supplies".'],
  ['CGST and SGST', 'Food served at your cafe is a sale within your state, so the bill shows CGST and SGST as two equal halves. IGST does not apply.'],
  ['What a tax invoice must show', 'Your name, address and GSTIN, a serial invoice number, date, items with HSN/SAC code (restaurant service is 9963), taxable value, CGST and SGST amounts, and the total.'],
];
function CafeGstGuide() {
  return <details className="rounded-xl border border-slate-200 bg-white p-4">
    <summary className="cursor-pointer text-sm font-semibold text-slate-800">GST rules and guidelines for cafes</summary>
    <dl className="mt-3 space-y-3 text-sm">{CAFE_GST_RULES.map(([title, text]) => <div key={title}><dt className="font-semibold text-slate-800">{title}</dt><dd className="mt-0.5 leading-relaxed text-slate-600">{text}</dd></div>)}</dl>
    <p className="mt-3 text-xs leading-relaxed text-slate-500">General guidance, not tax advice. Rates and limits change, so confirm with your accountant or on <a className="font-semibold underline" href="https://cbic-gst.gov.in" target="_blank" rel="noreferrer">cbic-gst.gov.in</a>.</p>
  </details>;
}
const BusinessTaxSettings = forwardRef(function BusinessTaxSettings({ category = '', onSavingChange, onMessage }, ref) {
  const isHotel = isHotelStayCategory(category);
  const isCafe = isFoodDiningCategory(category);
  const priceLabel = isHotel ? 'room or service' : isCafe ? 'menu item' : 'service';
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [configured, setConfigured] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const load = async () => {
    setLoading(true); setError('');
    try { const res = await httpClient.get('/business/setup/tax'); const data = res?.data ?? res; setForm({ ...initial, ...data }); setConfigured(data.configured); setLoaded(true); }
    catch (err) { setError(safeErrorMessage(err, 'Could not load tax settings.')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const save = async () => {
    if (loading || saving || !loaded) return;
    if (!form.stateCode) { setError('Choose your state of registration.'); return; }
    const gstin = form.gstin.trim().toUpperCase();
    if (form.registration !== 'UNREGISTERED' && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) { setError('Enter a valid 15-character GSTIN.'); return; }
    if (form.registration !== 'UNREGISTERED' && gstin.slice(0, 2) !== form.stateCode) { setError('GSTIN must start with your selected state code.'); return; }
    const rate = Number(form.defaultGstRate);
    if (form.registration === 'REGULAR' && (!/^\d+(\.\d{1,2})?$/.test(String(form.defaultGstRate)) || !Number.isFinite(rate) || rate < 0 || rate > 100)) { setError('Enter a GST rate between 0 and 100 with up to two decimal places.'); return; }
    setSaving(true); onSavingChange?.(true); setError('');
    try {
      const res = await httpClient.patch('/business/setup/tax', { registration: form.registration, stateCode: form.stateCode, ...(form.registration === 'UNREGISTERED' ? {} : { gstin }), defaultGstRate: form.registration === 'REGULAR' ? rate : 0, priceIncludesTax: form.priceIncludesTax });
      const data = res?.data ?? res;
      setForm({ ...initial, ...data }); setConfigured(true);
      window.dispatchEvent(new Event('business_tax_updated'));
      onMessage?.('success', isHotel ? 'Tax & GST saved. New hotel quotes and service bills now use these defaults.' : isCafe ? 'Tax & GST saved. Your menu and new bills now use these settings.' : 'Tax & GST saved. Your service prices and new bookings now use these settings.');
    } catch (err) { setError(safeErrorMessage(err, 'Could not save tax settings.')); }
    finally { setSaving(false); onSavingChange?.(false); }
  };
  useImperativeHandle(ref, () => ({ save }));
  const activeRate = form.registration === 'REGULAR' ? Number(form.defaultGstRate) || 0 : 0;
  const base = form.priceIncludesTax ? 1000 / (1 + activeRate / 100) : 1000;
  const tax = form.priceIncludesTax ? 1000 - base : base * activeRate / 100;
  const total = form.priceIncludesTax ? 1000 : base + tax;
  if (loading) return <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500"><Loader2 className="h-5 w-5 animate-spin" /> Loading Tax & GST…</div>;
  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6"><div className="flex items-center gap-3"><span className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><Receipt className="h-5 w-5" /></span><div><h2 className="text-base font-bold text-slate-900">Tax & GST</h2><p className="mt-1 text-sm text-slate-500">Set up your business tax details in one place.</p></div></div>{configured && <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> Configured</span>}</div>
    <div className="space-y-6 p-5 sm:p-6">
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}<button type="button" onClick={load} className="ml-3 font-semibold underline">Reload settings</button></div>}
      <fieldset disabled={saving || !loaded} className="grid gap-5 sm:grid-cols-2 disabled:opacity-70">
        <label className="text-sm font-semibold text-slate-700">GST registration<select aria-label="GST registration" className={fieldClass} value={form.registration} onChange={(event) => set('registration', event.target.value)}><option value="UNREGISTERED">Not registered for GST</option><option value="REGULAR">Regular GST</option><option value="COMPOSITION">Composition scheme</option></select></label>
        <label className="text-sm font-semibold text-slate-700">State of registration<select aria-label="State of registration" className={fieldClass} value={form.stateCode} onChange={(event) => set('stateCode', event.target.value)}><option value="">Select state</option>{GST_STATES.map(([code, name]) => <option key={code} value={code}>{code} · {name}</option>)}</select></label>
        {form.registration !== 'UNREGISTERED' && <label className="text-sm font-semibold text-slate-700">GSTIN<input aria-label="GSTIN" className={`${fieldClass} font-mono uppercase`} maxLength={15} value={form.gstin} onChange={(event) => set('gstin', event.target.value.toUpperCase().replace(/\s/g, ''))} placeholder="Enter your 15-character GSTIN" /></label>}
        {form.registration === 'REGULAR' && <label className="text-sm font-semibold text-slate-700">Default GST rate (%)<div className="relative"><input aria-label="Default service GST percentage" type="number" min="0" max="100" step="0.01" className={`${fieldClass} pr-10`} value={form.defaultGstRate} onChange={(event) => set('defaultGstRate', event.target.value)} /><Percent className="absolute right-3 top-5 h-4 w-4 text-slate-400" /></div></label>}
        {form.registration === 'REGULAR' && <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Price treatment<select aria-label="Service pricing" className={fieldClass} value={form.priceIncludesTax ? 'INCLUSIVE' : 'EXCLUSIVE'} onChange={(event) => set('priceIncludesTax', event.target.value === 'INCLUSIVE')}><option value="EXCLUSIVE">Add GST to the entered price</option><option value="INCLUSIVE">Entered prices already include GST</option></select></label>}
      </fieldset>
      <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-900">{form.registration === 'REGULAR' ? isHotel ? 'The business GST rate is the default for new room quotes and service bills. Specific accommodation tax slabs take priority where configured.' : isCafe ? 'Your saved GST rate applies automatically to your menu and new bills, including items added later. Discounts use the same GST settings.' : 'Your saved GST rate applies automatically to all services, including existing services and services added later. Offer prices use the same GST settings.' : 'GST will not be added to customer bills with this registration setting.'} Existing bookings and completed payments keep their recorded amounts.</div>
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><h3 className="text-sm font-semibold text-slate-800">Example · ₹1,000 entered {priceLabel} price</h3><div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">{[['Service value', base], [`CGST (${activeRate / 2}%)`, tax / 2], [`SGST (${activeRate / 2}%)`, tax / 2], ['Customer pays', total]].map(([label, value]) => <div key={label}><p className="text-slate-500">{label}</p><p className="mt-1 font-bold text-slate-900">₹{value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p></div>)}</div></div>
      {isCafe && <CafeGstGuide />}
      <button type="button" onClick={save} disabled={saving || !loaded} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">{saving && <Loader2 className="h-4 w-4 animate-spin" />}{saving ? 'Saving…' : 'Save Tax & GST'}</button>
    </div>
  </section>;
});
export default BusinessTaxSettings;
