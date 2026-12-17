import React, { useEffect, useState } from 'react';
import { Plus, ArrowUp, ArrowDown, Trash2, Eye } from 'lucide-react';
import { API_BASE_URL, apiError } from '../../lib/api';
import { adminService } from '../../services/adminService';

const SECTIONS = [
  { id: 'cafe', label: 'Café' },
  { id: 'stay', label: 'Stay (Hotels)' },
  { id: 'restaurant', label: 'Restaurant' },
  { id: 'grocery', label: 'Grocery' },
  { id: 'salon', label: 'Salon' },
  { id: 'pharmacy', label: 'Pharmacy' },
  { id: 'clinic', label: 'Clinic' },
  { id: 'ride', label: 'Ride' },
];

const emptyDraft = {
  imageUrl: '',
  alt: '',
  headline: '',
  ctaLabel: '',
  ctaDestination: '',
  status: 'PUBLISHED',
  startAt: '',
  endAt: '',
};

export function BrandCampaignsPage() {
  const [section, setSection] = useState('cafe');
  const [draft, setDraft] = useState(emptyDraft);
  return <CampaignEditor key={section} section={section} onSectionChange={setSection} draft={draft} setDraft={setDraft} />;
}

function CampaignEditor({ section, onSectionChange, draft, setDraft }) {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [previewIdx, setPreviewIdx] = useState(0);

  useEffect(() => {
    let active = true;
    adminService.getCategoryBanners(section).then(({ slides }) => {
      if (!active) return;
      setSlides(slides);
      setLoaded(true);
    }).catch((err) => {
      if (active) setError(apiError(err));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [section]);

  const busy = saving || uploading;

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    const reader = new FileReader();
    reader.onerror = () => {
      setError('Could not read the image.');
      setUploading(false);
    };
    reader.onload = async () => {
      try {
        setError('');
        const { imageUrl } = await adminService.uploadCategoryBanner(reader.result);
        setDraft((d) => ({ ...d, imageUrl }));
      } catch (err) {
        setError(apiError(err));
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const saveSlides = async (nextSlides, msg = 'Brand campaigns saved.') => {
    if (!loaded || busy) return false;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const { slides } = await adminService.saveCategoryBanners(section, nextSlides);
      setSlides(slides);
      setNotice(msg);
      return true;
    } catch (err) {
      setError(apiError(err));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleAddSlide = async (e) => {
    e.preventDefault();
    if (!draft.imageUrl || !draft.alt.trim()) {
      setError('Hero image and accessibility alt text are required.');
      return;
    }
    const next = [
      ...slides,
      {
        imageUrl: draft.imageUrl.trim(),
        alt: draft.alt.trim(),
        ...(draft.headline.trim() ? { headline: draft.headline.trim() } : {}),
        ...(draft.ctaLabel.trim() ? { ctaLabel: draft.ctaLabel.trim() } : {}),
        ...(draft.ctaDestination.trim() ? { ctaDestination: draft.ctaDestination.trim() } : {}),
        status: draft.status,
        ...(draft.startAt ? { startAt: new Date(draft.startAt).toISOString() } : {}),
        ...(draft.endAt ? { endAt: new Date(draft.endAt).toISOString() } : {}),
        timezone: 'Asia/Kolkata',
      },
    ];
    if (await saveSlides(next, `Campaign added to ${section.toUpperCase()} section.`)) {
      setDraft(emptyDraft);
    }
  };

  const moveSlide = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[idx], next[target]] = [next[target], next[idx]];
    void saveSlides(next, 'Display order updated.');
  };

  const toggleStatus = (idx, nextStatus) => {
    const next = slides.map((s, i) => (i === idx ? { ...s, status: nextStatus } : s));
    void saveSlides(next, `Campaign marked ${nextStatus}.`);
  };

  const removeSlide = (idx) => {
    const next = slides.filter((_, i) => i !== idx);
    void saveSlides(next, 'Campaign removed.');
  };

  const previewSlide = slides[previewIdx] || slides[0];
  const apiBase = new URL(API_BASE_URL, window.location.origin);

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">ENGAGEMENT · BRAND CAMPAIGNS</span>
          <h1>Section Hero Sliders &amp; Brand Campaigns</h1>
          <p>Upload hero banners, configure optional headlines &amp; CTAs, schedule IST dates, and preview per business section.</p>
        </div>
      </div>

      {error && <div className="master-error">{error}</div>}
      {notice && <div className="master-success">{notice}</div>}

      <div className="flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={busy}
            onClick={() => onSectionChange(s.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold border ${section === s.id ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-slate-700 border-slate-200'}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={handleAddSlide} className="lg:col-span-6 panel p-5 space-y-3 text-xs">
          <h2 className="text-sm font-bold text-slate-900">Add Campaign to {SECTIONS.find((s) => s.id === section)?.label}</h2>
          <label className="block font-medium text-slate-700">
            Upload Hero Image (JPG/PNG/WebP)
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={!loaded || busy} onChange={handleImageFile} className="mt-1 block w-full text-xs" />
          </label>
          <label className="block font-medium text-slate-700">
            Image URL
            <input required value={draft.imageUrl} onChange={(e) => setDraft((d) => ({ ...d, imageUrl: e.target.value }))} placeholder="/uploads/category-banners/..." className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5" />
          </label>
          <label className="block font-medium text-slate-700">
            Accessibility Alt Text (Required)
            <input required value={draft.alt} onChange={(e) => setDraft((d) => ({ ...d, alt: e.target.value }))} placeholder="e.g. Monsoon Coffee Offer banner" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="block font-medium text-slate-700">
              Optional Headline
              <input value={draft.headline} onChange={(e) => setDraft((d) => ({ ...d, headline: e.target.value }))} placeholder="Flat 20% off Morning Brews" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5" />
            </label>
            <label className="block font-medium text-slate-700">
              Status
              <select value={draft.status} onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5">
                <option value="PUBLISHED">PUBLISHED</option>
                <option value="DRAFT">DRAFT</option>
                <option value="DISABLED">DISABLED</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="block font-medium text-slate-700">
              Optional Button Label
              <input value={draft.ctaLabel} onChange={(e) => setDraft((d) => ({ ...d, ctaLabel: e.target.value }))} placeholder="Explore Now" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5" />
            </label>
            <label className="block font-medium text-slate-700">
              Destination (In-App Route or https://)
              <input value={draft.ctaDestination} onChange={(e) => setDraft((d) => ({ ...d, ctaDestination: e.target.value }))} placeholder="/category/cafe or https://..." className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="block font-medium text-slate-700">
              Start Date (IST · Asia/Kolkata)
              <input type="datetime-local" value={draft.startAt} onChange={(e) => setDraft((d) => ({ ...d, startAt: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5" />
            </label>
            <label className="block font-medium text-slate-700">
              End Date (IST · Asia/Kolkata)
              <input type="datetime-local" value={draft.endAt} onChange={(e) => setDraft((d) => ({ ...d, endAt: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5" />
            </label>
          </div>
          <button type="submit" disabled={!loaded || busy} className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800">
            <Plus size={14} /> {saving ? 'Saving...' : 'Save Campaign Slide'}
          </button>
        </form>

        <div className="lg:col-span-6 panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><Eye size={15} /> Live Section Preview ({section.toUpperCase()})</h2>
            <span className="text-[11px] text-slate-500">Timezone: Asia/Kolkata (IST)</span>
          </div>
          {loading ? <p role="status" className="text-sm text-slate-600">Loading campaigns…</p> : previewSlide ? (
            <div className="relative h-48 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <img src={new URL(previewSlide.imageUrl, apiBase).href} alt={previewSlide.alt} className="h-full w-full object-cover" />
              {(previewSlide.headline || previewSlide.ctaLabel) && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-4 text-white flex items-end justify-between gap-2">
                  <p className="text-sm font-bold">{previewSlide.headline}</p>
                  {previewSlide.ctaLabel && <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-900">{previewSlide.ctaLabel}</span>}
                </div>
              )}
            </div>
          ) : loaded && (
            <div className="h-48 flex items-center justify-center rounded-2xl border border-dashed border-slate-300 text-xs text-slate-400">
              No active slides — hero &amp; spacing hidden in app.
            </div>
          )}

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {slides.map((s, idx) => (
              <div key={`${s.imageUrl}-${idx}`} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5 text-xs">
                <button type="button" onClick={() => setPreviewIdx(idx)} className="text-left flex-1 truncate">
                  <strong className="text-slate-900">#{idx + 1} · {s.headline || s.alt}</strong>
                  <span className="block text-[11px] text-slate-500">Status: {s.status || 'PUBLISHED'}</span>
                </button>
                <div className="flex items-center gap-1">
                  <button type="button" disabled={busy} onClick={() => moveSlide(idx, -1)} className="p-1 text-slate-600 hover:bg-slate-100 rounded"><ArrowUp size={13} /></button>
                  <button type="button" disabled={busy} onClick={() => moveSlide(idx, 1)} className="p-1 text-slate-600 hover:bg-slate-100 rounded"><ArrowDown size={13} /></button>
                  <button type="button" disabled={busy} onClick={() => toggleStatus(idx, (s.status || 'PUBLISHED') === 'PUBLISHED' ? 'DISABLED' : 'PUBLISHED')} className="rounded border px-2 py-0.5 text-[11px]">
                    {(s.status || 'PUBLISHED') === 'PUBLISHED' ? 'Disable' : 'Publish'}
                  </button>
                  <button type="button" disabled={busy} onClick={() => removeSlide(idx)} className="p-1 text-rose-600 hover:bg-rose-50 rounded"><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
