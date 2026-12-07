import { StaffLink as Link } from '@/shared/components/navigation/StaffLink';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Scissors, Loader2 } from 'lucide-react';
import { salonServiceService, SALON_SERVICE_CATEGORIES, SALON_GENDER_TARGETS } from '../services/salonServiceService';
import { ServiceMediaEditor, ServiceMediaGallery } from '../components/ServiceMedia';

const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100';
const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value || 0);

export default function SalonAddServicePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', category: SALON_SERVICE_CATEGORIES[0], gender: 'Unisex', durationMinutes: '45', price: '', description: '', status: 'AVAILABLE', popularityBadge: '', includedItems: [], media: [] });
  const [includedText, setIncludedText] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const field = (key, value) => setForm(current => ({ ...current, [key]: value }));
  async function submit(e) {
    e.preventDefault();
    if (saving || uploading) return;
    if (!form.name.trim()) { setError('Enter a service name.'); return; }
    const duration = Number(form.durationMinutes);
    const price = Number(form.price);
    if (!Number.isInteger(duration) || duration < 1 || duration > 1440) { setError('Enter a duration between 1 and 1440 whole minutes.'); return; }
    if (!Number.isFinite(price) || price <= 0) { setError('Enter a standard price greater than zero.'); return; }
    setSaving(true); setError('');
    try {
      await salonServiceService.addService({ ...form, name: form.name.trim(), durationMinutes: duration, price, includedItems: includedText.split(',').map(t => t.trim()).filter(Boolean), popularityBadge: form.popularityBadge || null });
      navigate('/salon/services', { state: { notice: 'Service saved successfully.' } });
    } catch (err) { setError(err.message || 'Unable to save the service. Please try again.'); setSaving(false); }
  }
  return <div className="owner-page-container mx-auto max-w-7xl space-y-6 px-4 pb-4 pt-0 sm:px-6 sm:pb-6">
    <div><h1 className="text-2xl font-bold text-slate-900">Add a service</h1><p className="mt-2 text-sm text-slate-500">Add the details and media customers will see when choosing a service.</p></div>
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
      <form onSubmit={submit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <fieldset disabled={saving} className="space-y-6 disabled:opacity-70">
          <label className="block text-sm font-semibold text-slate-700">Service name<input required maxLength={200} value={form.name} onChange={e => field('name', e.target.value)} placeholder="e.g. Signature haircut" className={inputClass} /></label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">Category<select value={form.category} onChange={e => field('category', e.target.value)} className={inputClass}>{SALON_SERVICE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
            <label className="text-sm font-semibold text-slate-700">For<select value={form.gender} onChange={e => field('gender', e.target.value)} className={inputClass}>{SALON_GENDER_TARGETS.map(c => <option key={c}>{c}</option>)}</select></label>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">Duration (minutes)<input type="number" inputMode="numeric" min="1" max="1440" step="1" required value={form.durationMinutes} onChange={e => field('durationMinutes', e.target.value)} className={inputClass} /><span className="mt-2 block text-xs font-normal text-slate-500">Type the total time needed for this service.</span></label>
            <label className="text-sm font-semibold text-slate-700">Standard price (INR)<input type="number" inputMode="decimal" min="0.01" step="0.01" required value={form.price} onChange={e => field('price', e.target.value)} placeholder="0.00" className={inputClass} /><span className="mt-2 block text-xs font-normal text-slate-500">Your business GST settings apply automatically.</span></label>
          </div>
          <label className="block text-sm font-semibold text-slate-700">Description<textarea rows={4} value={form.description} onChange={e => field('description', e.target.value)} placeholder="Describe the experience and what customers can expect." className={inputClass} /></label>
          <ServiceMediaEditor value={form.media} onChange={media => field('media', media)} onBusyChange={setUploading} disabled={saving} />
          <label className="block text-sm font-semibold text-slate-700">What's included<input value={includedText} onChange={e => setIncludedText(e.target.value)} placeholder="Consultation, hair wash, styling" className={inputClass} /><span className="mt-2 block text-xs font-normal text-slate-500">Separate each item with a comma.</span></label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">Availability<select value={form.status} onChange={e => field('status', e.target.value)} className={inputClass}><option value="AVAILABLE">Available</option><option value="UNAVAILABLE">Unavailable</option></select></label>
            <label className="text-sm font-semibold text-slate-700">Badge (optional)<select value={form.popularityBadge} onChange={e => field('popularityBadge', e.target.value)} className={inputClass}><option value="">No badge</option>{['Best Seller', 'Trending', 'Popular', 'Premium', 'Bridal Special'].map(b => <option key={b}>{b}</option>)}</select></label>
          </div>
        </fieldset>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5"><Link to="/salon/services" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-600">Cancel</Link><button type="submit" disabled={saving || uploading} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white disabled:opacity-50">{saving && <Loader2 className="h-4 w-4 animate-spin" />}{saving ? 'Saving...' : 'Save service'}</button></div>
      </form>
      <aside className="space-y-4 lg:sticky lg:top-24"><p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Customer preview</p><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {form.media.length ? <div className="p-4 pb-0"><ServiceMediaGallery media={form.media} compact /></div> : <div className="flex h-40 items-center justify-center bg-emerald-50 text-emerald-300"><Scissors className="h-12 w-12" /></div>}
        <div className="space-y-4 p-5"><span className="text-xs font-semibold text-emerald-700">{form.category}</span><h2 className="text-xl font-bold text-slate-900">{form.name || 'Your service name'}</h2><p className="whitespace-pre-line text-sm text-slate-500">{form.description || 'Your service description will appear here.'}</p><div className="flex items-center justify-between border-t border-slate-100 pt-4"><span className="flex items-center gap-2 text-sm text-slate-500"><Clock className="h-4 w-4" />{form.durationMinutes || 0} min</span><span className="text-xl font-bold text-slate-900">{money(Number(form.price))}</span></div><p className="text-xs text-slate-400">Standard price shown. GST follows your business settings.</p></div>
      </div></aside>
    </div>
  </div>;
}
