import { StaffLink as Link } from '@/shared/components/navigation/StaffLink';
import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { httpClient } from '@/core/api/httpClient';
import { Plus, MoreVertical, Pencil, Trash2, Search, Clock, Scissors, X, Loader2, Sparkles, Check } from 'lucide-react';
import { salonServiceService, SALON_SERVICE_CATEGORIES, SALON_GENDER_TARGETS, servicePayablePrice } from '../services/salonServiceService';
import { ServiceMediaEditor, ServiceMediaGallery } from '../components/ServiceMedia';
import { extractPhotoUrls, fetchBranchHighlightPhotos, updateBranchHighlightPhotos } from '@/shared/utils/highlightsHelper';

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value || 0);
const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100';

function ServiceMenu({ service, onEdit, onDelete, disabled }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = e => { if (!root.current?.contains(e.target)) setOpen(false); };
    const escape = e => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape);
    root.current?.querySelector('[role="menuitem"]')?.focus();
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, [open]);
  return <div ref={root} className="relative">
    <button ref={trigger} type="button" aria-label={`Actions for ${service.name}`} aria-haspopup="menu" aria-expanded={open} disabled={disabled} onClick={() => setOpen(!open)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-emerald-500"><MoreVertical className="h-5 w-5" /></button>
    {open && <div role="menu" aria-label={`${service.name} actions`} onKeyDown={e => {
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        e.preventDefault(); const items = Array.from(e.currentTarget.querySelectorAll('[role="menuitem"]')); const index = items.indexOf(document.activeElement);
        items[e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (index + (e.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length]?.focus();
      }
      if (e.key === 'Tab') setOpen(false);
    }} className="absolute right-0 top-11 z-20 w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
      <button role="menuitem" type="button" onClick={() => { setOpen(false); onEdit(service); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 focus:bg-slate-100"><Pencil className="h-4 w-4" />Edit service</button>
      <button role="menuitem" type="button" onClick={() => { setOpen(false); onDelete(service); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 focus:bg-red-50"><Trash2 className="h-4 w-4" />Delete service</button>
    </div>}
  </div>;
}

function EditServiceDialog({ service, highlightPhotos = [], onClose, onSaved }) {
  const [form, setForm] = useState({ name: service.name, price: service.price, durationMinutes: service.durationMinutes, description: service.description || '', status: service.status, media: service.media || [] });
  const [addToHighlights, setAddToHighlights] = useState(() => {
    const photos = extractPhotoUrls(service.media || []);
    return photos.length > 0 && photos.every((u) => highlightPhotos.includes(u));
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const field = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const dialogPhotoUrls = extractPhotoUrls(form.media);
  useEffect(() => { dialog.current?.showModal(); return () => dialog.current?.close(); }, []);
  async function save(e) {
    e.preventDefault(); if (saving || uploading) return;
    const durationMinutes = Number(form.durationMinutes), price = Number(form.price);
    if (!form.name.trim() || !Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 1440 || !Number.isFinite(price) || price <= 0) { setError('Enter a name, a positive price, and a duration of 1 to 1440 whole minutes.'); return; }
    setSaving(true); setError('');
    try {
      await salonServiceService.updateService(service.id, { ...form, name: form.name.trim(), price, durationMinutes });
      if (addToHighlights && dialogPhotoUrls.length > 0) {
        await updateBranchHighlightPhotos({ urls: dialogPhotoUrls, action: 'add' }).catch(() => {});
      }
      onSaved();
    }
    catch (err) { setError(err.message || 'Unable to save changes.'); setSaving(false); }
  }
  return <dialog ref={dialog} aria-labelledby="edit-service-title" onCancel={e => { e.preventDefault(); if (!saving && !uploading) onClose(); }} className="max-h-[90vh] w-[min(640px,94vw)] overflow-y-auto rounded-2xl border-0 bg-white p-0 shadow-2xl backdrop:bg-slate-900/40">
    <form onSubmit={save} className="space-y-5 p-6">
      <div className="flex items-center justify-between"><h2 id="edit-service-title" className="text-xl font-bold text-slate-900">Edit service</h2><button type="button" disabled={saving || uploading} onClick={onClose} aria-label="Close edit service" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
      <fieldset disabled={saving} className="space-y-5">
        <label className="block text-sm font-semibold text-slate-700">Service name<input required maxLength={200} value={form.name} onChange={e => field('name', e.target.value)} className={inputClass} autoFocus /></label>
        <div className="grid grid-cols-2 gap-4"><label className="text-sm font-semibold text-slate-700">Standard price (INR)<input type="number" min="0.01" step="0.01" required value={form.price} onChange={e => field('price', e.target.value)} className={inputClass} /></label><label className="text-sm font-semibold text-slate-700">Duration (minutes)<input type="number" min="1" max="1440" step="1" required value={form.durationMinutes} onChange={e => field('durationMinutes', e.target.value)} className={inputClass} /></label></div>
        <label className="block text-sm font-semibold text-slate-700">Description<textarea rows={3} value={form.description} onChange={e => field('description', e.target.value)} className={inputClass} /></label>
        <ServiceMediaEditor value={form.media} onChange={media => field('media', media)} onBusyChange={setUploading} disabled={saving} />
        {dialogPhotoUrls.length > 0 && (
          <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={addToHighlights}
              onChange={(e) => setAddToHighlights(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-amber-400 accent-amber-600"
            />
            <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              Add uploaded service photo{dialogPhotoUrls.length > 1 ? 's' : ''} to Profile Highlights
            </span>
          </label>
        )}
        <label className="block text-sm font-semibold text-slate-700">Availability<select value={form.status} onChange={e => field('status', e.target.value)} className={inputClass}><option value="AVAILABLE">Available</option><option value="UNAVAILABLE">Unavailable</option></select></label>
      </fieldset>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" disabled={saving || uploading} onClick={onClose} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-600">Cancel</button><button disabled={saving || uploading} className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving...' : 'Save changes'}</button></div>
    </form>
  </dialog>;
}

export default function SalonAllServicesPage() {
  const location = useLocation();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [availability, setAvailability] = useState('ALL');
  const [gender, setGender] = useState('ALL');
  const [editing, setEditing] = useState(null);
  const [pending, setPending] = useState(null);
  const [highlightPhotos, setHighlightPhotos] = useState([]);
  const [highlightingId, setHighlightingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  useEffect(() => {
    let alive = true;
    const loadHighlights = async () => {
      const photos = await fetchBranchHighlightPhotos();
      if (alive) setHighlightPhotos(photos);
    };
    const fetch = async () => {
      try {
        const response = await httpClient.get('/business/salon/services');
        const rows = response?.data ?? response;
        if (!Array.isArray(rows)) throw new Error('Invalid service response.');
        if (alive) { salonServiceService.replaceCache(rows); setServices(rows); setLoading(false); }
      } catch { if (alive) { setError('Unable to refresh services. Check your connection and try again.'); setLoading(false); } }
    };
    const sync = () => setServices(salonServiceService.getServices());
    const syncHighlights = (e) => {
      if (Array.isArray(e?.detail?.highlightPhotos)) setHighlightPhotos(e.detail.highlightPhotos);
      else loadHighlights();
    };
    fetch();
    loadHighlights();
    const timer = setInterval(fetch, 10000);
    window.addEventListener('salon_services_changed', sync);
    window.addEventListener('business_tax_updated', fetch);
    window.addEventListener('branch_highlights_changed', syncHighlights);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener('salon_services_changed', sync);
      window.removeEventListener('business_tax_updated', fetch);
      window.removeEventListener('branch_highlights_changed', syncHighlights);
    };
  }, []);
  async function toggleServiceHighlights(service) {
    const photoUrls = extractPhotoUrls(service.media || []);
    if (!photoUrls.length || highlightingId) return;
    const alreadyInHighlights = photoUrls.every((u) => highlightPhotos.includes(u));
    setHighlightingId(service.id);
    setError('');
    try {
      const res = await updateBranchHighlightPhotos({
        urls: photoUrls,
        action: alreadyInHighlights ? 'remove' : 'add',
      });
      setHighlightPhotos(res.highlightPhotos);
      setNotice(
        alreadyInHighlights
          ? `Removed "${service.name}" photo(s) from Highlights.`
          : `Added "${service.name}" photo(s) to Profile Highlights!`,
      );
    } catch (err) {
      setError(err.message || 'Could not update Highlights.');
    } finally {
      setHighlightingId(null);
    }
  }
  async function toggle(service) {
    setPending(service.id); setError('');
    try { await salonServiceService.toggleAvailability(service.id); setNotice('Availability updated.'); }
    catch (err) { setError(err.message || 'Unable to update availability.'); }
    finally { setPending(null); }
  }
  async function remove(service) {
    if (!window.confirm(`Delete "${service.name}"? Existing appointments will keep their saved details.`)) return;
    setPending(service.id); setError('');
    try { await salonServiceService.deleteService(service.id); setNotice('Service deleted.'); }
    catch (err) { setError(err.message || 'Unable to delete this service.'); }
    finally { setPending(null); }
  }
  const visible = services.filter(s => (!search || `${s.name} ${s.description || ''}`.toLowerCase().includes(search.toLowerCase())) && (category === 'ALL' || s.category === category) && (availability === 'ALL' || s.status === availability) && (gender === 'ALL' || s.gender === gender));
  const available = services.filter(s => s.status === 'AVAILABLE').length;
  return <div className="owner-page-container mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
    <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-3 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-2xl font-bold text-slate-900">All Services & Availability</h1><p className="mt-2 text-sm text-slate-500">Manage your services, media and availability in one place.</p></div><Link to="/salon/services/new" className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Add service</Link></div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[['Total services', services.length], ['Available', available], ['Unavailable', services.length - available], ['Average price', money(services.length ? services.reduce((sum, item) => sum + Number(item.price || 0), 0) / services.length : 0)]].map(([label, count]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{count}</p></div>)}</div>
    {error && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}<button type="button" onClick={() => setError('')} aria-label="Dismiss error" className="float-right"><X className="h-4 w-4" /></button></div>}
    {notice && <div role="status" className="flex justify-between rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><X className="h-4 w-4" /></button></div>}
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4"><div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input aria-label="Search services" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search services..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm" /></div><select aria-label="Filter by category" value={category} onChange={e => setCategory(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="ALL">All categories</option>{SALON_SERVICE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select><select aria-label="Filter by availability" value={availability} onChange={e => setAvailability(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="ALL">All availability</option><option value="AVAILABLE">Available</option><option value="UNAVAILABLE">Unavailable</option></select><select aria-label="Filter by service audience" value={gender} onChange={e => setGender(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="ALL">All audiences</option>{SALON_GENDER_TARGETS.map(g => <option key={g}>{g}</option>)}</select>{(search || category !== 'ALL' || availability !== 'ALL' || gender !== 'ALL') && <button type="button" onClick={() => { setSearch(''); setCategory('ALL'); setAvailability('ALL'); setGender('ALL'); }} className="rounded-xl px-3 py-2 text-sm font-semibold text-emerald-700">Clear filters</button>}</div>
    {loading ? <div role="status" className="flex justify-center gap-2 py-20 text-slate-500"><Loader2 className="h-5 w-5 animate-spin" />Loading services...</div> : !visible.length ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center"><Scissors className="mx-auto mb-4 h-9 w-9 text-slate-300" /><h2 className="font-semibold text-slate-800">{services.length ? 'No matching services' : 'Add your first service'}</h2><p className="mt-2 text-sm text-slate-500">{services.length ? 'Try another search or filter.' : 'Show customers what you offer with photos, videos and clear pricing.'}</p></div> : <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">{visible.map(service => <article key={service.id} className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="mb-3 flex items-start justify-between gap-2"><div><p className="text-xs font-semibold text-emerald-700">{service.category}</p>{service.popularityBadge && <span className="mt-2 inline-block rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">{service.popularityBadge}</span>}</div><ServiceMenu service={service} onEdit={setEditing} onDelete={remove} disabled={pending === service.id} /></div>
      <ServiceMediaGallery media={service.media || []} compact />
      {(() => {
        const photoUrls = extractPhotoUrls(service.media || []);
        if (!photoUrls.length) return null;
        const inHighlights = photoUrls.every((u) => highlightPhotos.includes(u));
        const busyHl = highlightingId === service.id;
        return (
          <div className="mt-2 flex items-center">
            <button
              type="button"
              disabled={busyHl}
              onClick={() => toggleServiceHighlights(service)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold border transition-all disabled:opacity-50 ${
                inHighlights
                  ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-amber-400 hover:bg-amber-50/50'
              }`}
            >
              {busyHl ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : inHighlights ? (
                <Check className="h-3.5 w-3.5 text-amber-700" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span>{inHighlights ? 'Added to Highlights' : 'Add to Highlights'}</span>
            </button>
          </div>
        );
      })()}
      <h2 className="mt-2 text-lg font-bold text-slate-900">{service.name}</h2><p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-500">{service.description}</p>
      <div className="my-4 flex flex-wrap gap-3 text-xs text-slate-500"><span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{service.durationMinutes} min</span><span>{service.gender}</span></div>
      {!!service.includedItems?.length && <div className="mb-4 flex flex-wrap gap-1.5">{service.includedItems.map((item, i) => <span key={i} className="rounded-md bg-slate-50 px-2 py-1 text-xs text-slate-500">{item}</span>)}</div>}
      <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4"><div><p className="text-xs text-slate-400">Standard price</p><p className="mt-1 text-xl font-bold text-slate-900">{money(service.price)}</p>{servicePayablePrice(service) !== Number(service.price) && <p className="mt-1 text-xs text-slate-500">{money(servicePayablePrice(service))} incl. GST</p>}</div><button type="button" role="switch" aria-checked={service.status === 'AVAILABLE'} aria-label={`Availability for ${service.name}`} disabled={pending === service.id} onClick={() => toggle(service)} className="flex items-center gap-2 rounded-lg py-2 text-xs font-semibold text-slate-600 disabled:opacity-50"><span className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${service.status === 'AVAILABLE' ? 'bg-emerald-500' : 'bg-slate-300'}`}><span className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${service.status === 'AVAILABLE' ? 'translate-x-4' : ''}`} /></span>{service.status === 'AVAILABLE' ? 'Available' : 'Unavailable'}</button></div>
    </article>)}</div>}
    {editing && <EditServiceDialog key={editing.id} service={editing} highlightPhotos={highlightPhotos} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setNotice('Service updated successfully.'); }} />}
  </div>;
}
