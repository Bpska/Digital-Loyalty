/**
 * HeyLanePageEditor — Business admin page editor
 *
 * Lets the business admin manage every piece of content that appears on the
 * customer-facing HeyLane Place page (matching both app screenshots):
 *   • Multiple business photos (carousel)
 *   • Logo / brand icon
 *   • Business name, category, tagline, description
 *   • Location: address fields + lat/lng coordinates
 *   • Opening hours per day
 *   • Contact phone + "Replies in HeyLane Chat" toggle
 *   • Vibe tags (quiet, coffee, WiFi, …)
 *   • Featured quote highlight
 *   • Featured offer (price + text)
 *
 * API wiring:
 *   GET  /api/v1/branches           → load primary branch to pre-fill
 *   PATCH /api/v1/branches/:id      → save all fields (address + metadata)
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera, MapPin, Clock, Phone, MessageSquare, Tag, Quote,
  Plus, Trash2, Save, CheckCircle2, AlertCircle, Eye, EyeOff,
  Globe, Instagram, Facebook, Loader2, Upload, X, ChevronDown,
  Image, Ticket, Star, Building2, Sparkles, GripVertical
} from 'lucide-react';
import PageHeader from '@/shared/components/ui/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { httpClient } from '@/core/api/httpClient';

// ─── Constants ───────────────────────────────────────────────────────────────

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const VIBE_TAGS = [
  'Quiet before 10', 'WiFi available', 'Pet friendly', 'Outdoor seating',
  'Live music', 'Good for work', 'Family friendly', 'Takeaway', 'Dine in',
  'South Indian', 'Filter coffee', 'Vegan options', 'Air conditioned',
  'Parking available', 'Kids friendly', 'Late night', 'Early morning',
];

const CATEGORY_ICONS = [
  { label: 'Café', value: '☕' },
  { label: 'Restaurant', value: '🍽️' },
  { label: 'Bakery', value: '🥐' },
  { label: 'Hotel', value: '🏨' },
  { label: 'Pharmacy', value: '💊' },
  { label: 'Grocery', value: '🛒' },
  { label: 'Salon', value: '✂️' },
  { label: 'Spa', value: '💆' },
  { label: 'Gym', value: '🏋️' },
  { label: 'Clinic', value: '🏥' },
  { label: 'Store', value: '🏪' },
  { label: 'Other', value: '📍' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const defaultHours = () =>
  Object.fromEntries(
    DAYS.map((d) => [d, { open: '07:00', close: '23:00', closed: false }])
  );

const emptyState = () => ({
  // Address fields (top-level on branch)
  name: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  latitude: '',
  longitude: '',
  // Page metadata (stored in branch.metadata JSON)
  tagline: '',
  description: '',
  logoUrl: '',
  coverPhotos: [],
  openingHours: defaultHours(),
  website: '',
  instagram: '',
  facebook: '',
  tags: [],
  featuredQuote: '',
  replyInChat: true,
  offerText: '',
  offerPrice: '',
  categoryIcon: '☕',
});

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionLabel({ icon: Icon, children, color = 'orange' }) {
  const colorMap = {
    orange: 'text-orange-500',
    emerald: 'text-emerald-500',
    blue: 'text-blue-500',
    purple: 'text-purple-500',
    amber: 'text-amber-500',
  };
  return (
    <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
      <Icon className={`w-4 h-4 ${colorMap[color]}`} />
      {children}
    </CardTitle>
  );
}

function FieldLabel({ children, hint }) {
  return (
    <label className="block text-xs font-bold text-slate-700 mb-1">
      {children}
      {hint && <span className="ml-1 font-normal text-slate-400">{hint}</span>}
    </label>
  );
}

function PhotoCard({ url, onRemove, index }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video flex items-center justify-center">
      {url ? (
        <>
          <img
            src={url}
            alt={`Business photo ${index + 1}`}
            className="w-full h-full object-cover"
            onLoad={() => setLoaded(true)}
            onError={() => setLoaded(false)}
          />
          {!loaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-100">
              <Image className="w-6 h-6 text-slate-400" />
            </div>
          )}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <button
              onClick={onRemove}
              className="bg-red-500 text-white rounded-full p-1.5 shadow-lg hover:bg-red-600 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          {index === 0 && (
            <span className="absolute top-2 left-2 bg-slate-900/70 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
              Cover
            </span>
          )}
        </>
      ) : (
        <div className="text-slate-400 flex flex-col items-center gap-1 p-4">
          <Image className="w-8 h-8" />
          <span className="text-xs">Invalid URL</span>
        </div>
      )}
    </div>
  );
}

function AppPreview({ data }) {
  const firstPhoto = data.coverPhotos?.[0] || '';
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden max-w-xs mx-auto">
      {/* Hero image */}
      <div className="relative h-44 bg-slate-200 overflow-hidden">
        {firstPhoto ? (
          <img src={firstPhoto} alt="Cover" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300">
            <Building2 className="w-10 h-10 text-slate-400" />
          </div>
        )}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
          <div className="flex items-center gap-1 mb-1">
            <span className="text-xs text-white/80 font-medium">
              {data.categoryIcon} {data.city?.toUpperCase() || 'YOUR CITY'}
            </span>
          </div>
          <div className="text-white font-bold text-lg leading-tight">{data.name || 'Your Business Name'}</div>
          <div className="text-white/70 text-xs mt-0.5">{data.tagline || 'Your tagline here'}</div>
        </div>
        {/* Photo count pill */}
        {data.coverPhotos?.length > 1 && (
          <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full font-medium">
            1 / {data.coverPhotos.length}
          </div>
        )}
      </div>

      {/* Info bar */}
      <div className="flex border-b border-slate-100">
        <div className="flex-1 p-2 text-center border-r border-slate-100">
          <div className="text-[11px] font-bold text-slate-800">8 min</div>
          <div className="text-[10px] text-slate-500">walk</div>
        </div>
        <div className="flex-1 p-2 text-center border-r border-slate-100">
          <div className="text-[11px] font-bold text-emerald-600">● Open</div>
          <div className="text-[10px] text-slate-500">
            till {data.openingHours?.Monday?.close || '11 pm'}
          </div>
        </div>
        <div className="flex-1 p-2 text-center">
          <div className="text-[11px] font-bold text-amber-600">⬡ 640</div>
          <div className="text-[10px] text-slate-500">your points</div>
        </div>
      </div>

      {/* Featured quote */}
      {data.featuredQuote && (
        <div className="p-3 border-b border-slate-100 bg-slate-50/50">
          <div className="text-amber-500 text-lg font-black leading-none mb-1">"</div>
          <div className="text-sm font-semibold text-slate-800 leading-snug italic">
            {data.featuredQuote}
          </div>
        </div>
      )}

      {/* Offer */}
      {data.offerText && (
        <div className="m-3 bg-amber-400 rounded-xl p-3 flex items-center gap-2">
          <div>
            <div className="text-sm font-black text-slate-900">{data.offerPrice || '₹99'}</div>
            <div className="text-[10px] font-bold text-slate-700">OFFER</div>
          </div>
          <div className="text-xs font-semibold text-slate-900 leading-tight">{data.offerText}</div>
        </div>
      )}

      {/* Address */}
      <div className="px-3 py-2 flex items-center gap-2 border-t border-slate-100">
        <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
        <span className="text-xs text-slate-600 truncate">
          {[data.addressLine1, data.city].filter(Boolean).join(', ') || 'Your address'}
        </span>
      </div>

      {/* Chat */}
      {data.replyInChat && (
        <div className="px-3 py-2 flex items-center justify-between border-t border-slate-100">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-600">Replies in HeyLane Chat</span>
          </div>
          <span className="text-xs font-bold text-emerald-600">Message</span>
        </div>
      )}

      {/* CTA button */}
      <div className="p-3">
        <div className="bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-full text-center">
          Message {data.name || 'Business'}
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function HeyLanePageEditor() {
  const [form, setForm] = useState(emptyState());
  const [branchId, setBranchId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null); // { type: 'success'|'error', message }
  const [photoInput, setPhotoInput] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const fileInputRef = useRef(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // ── Load primary branch ────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const { data: branches } = await httpClient.get('/branches');
        const primary = branches.find((b) => b.isPrimary) || branches[0];
        if (!primary) { setLoading(false); return; }

        setBranchId(primary.id);
        const meta = primary.metadata || {};
        setForm({
          name: primary.name || '',
          phone: primary.phone || '',
          addressLine1: primary.addressLine1 || '',
          addressLine2: primary.addressLine2 || '',
          city: primary.city || '',
          state: primary.state || '',
          postalCode: primary.postalCode || '',
          latitude: primary.latitude?.toString() || '',
          longitude: primary.longitude?.toString() || '',
          tagline: meta.tagline || '',
          description: meta.description || '',
          logoUrl: meta.logoUrl || '',
          coverPhotos: Array.isArray(meta.coverPhotos) ? meta.coverPhotos : [],
          openingHours: meta.openingHours || defaultHours(),
          website: meta.website || '',
          instagram: meta.instagram || '',
          facebook: meta.facebook || '',
          tags: Array.isArray(meta.tags) ? meta.tags : [],
          featuredQuote: meta.featuredQuote || '',
          replyInChat: meta.replyInChat !== undefined ? meta.replyInChat : true,
          offerText: meta.offerText || '',
          offerPrice: meta.offerPrice || '',
          categoryIcon: meta.categoryIcon || '☕',
        });
      } catch (err) {
        showToast('error', 'Failed to load branch data. Check your connection.');
      } finally {
        setLoading(false);
      }
    })();
  }, [showToast]);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setMeta = (key, value) => set(key, value);

  const setHours = (day, field, value) =>
    setForm((f) => ({
      ...f,
      openingHours: {
        ...f.openingHours,
        [day]: { ...f.openingHours[day], [field]: value },
      },
    }));

  const toggleTag = (tag) =>
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag],
    }));

  const addPhoto = (url) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    if (form.coverPhotos.includes(trimmed)) return;
    setForm((f) => ({ ...f, coverPhotos: [...f.coverPhotos, trimmed] }));
    setPhotoInput('');
  };

  const removePhoto = (idx) =>
    setForm((f) => ({ ...f, coverPhotos: f.coverPhotos.filter((_, i) => i !== idx) }));

  // File picker → data URL
  const handleFilePick = (e) => {
    Array.from(e.target.files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const url = ev.target.result;
        setForm((f) => ({ ...f, coverPhotos: [...f.coverPhotos, url] }));
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  // ── Save ───────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!branchId) {
      showToast('error', 'No branch found. Please create a branch first in Setup.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone || undefined,
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2 || undefined,
        city: form.city.trim(),
        state: form.state.trim(),
        postalCode: form.postalCode.trim(),
        latitude: form.latitude ? parseFloat(form.latitude) : undefined,
        longitude: form.longitude ? parseFloat(form.longitude) : undefined,
        metadata: {
          tagline: form.tagline,
          description: form.description,
          logoUrl: form.logoUrl,
          coverPhotos: form.coverPhotos,
          openingHours: form.openingHours,
          website: form.website,
          instagram: form.instagram,
          facebook: form.facebook,
          tags: form.tags,
          featuredQuote: form.featuredQuote,
          replyInChat: form.replyInChat,
          offerText: form.offerText,
          offerPrice: form.offerPrice,
          categoryIcon: form.categoryIcon,
        },
      };
      await httpClient.patch(`/branches/${branchId}`, payload);
      showToast('success', 'Your HeyLane page has been updated! Changes will appear in the app.');
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Save failed';
      showToast('error', `Could not save: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/60 pb-24">
      <PageHeader
        title="My HeyLane Page"
        description="Everything customers see when they tap your business in the HeyLane app"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setShowPreview((v) => !v)}
              className="text-xs gap-1.5 border-slate-300"
            >
              {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPreview ? 'Hide' : 'Preview'}
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs gap-1.5"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save Page
            </Button>
          </div>
        }
      />

      {/* Toast */}
      {toast && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div
            className={`p-4 rounded-xl border text-sm font-semibold flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            )}
            {toast.message}
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className={`grid gap-6 ${showPreview ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'}`}>
          {/* ── LEFT: editor ── */}
          <div className={`space-y-6 ${showPreview ? 'lg:col-span-2' : ''}`}>

            {/* ── 1. BUSINESS IDENTITY ── */}
            <Card className="rounded-2xl border-slate-200 shadow-xs">
              <CardHeader className="pb-3">
                <SectionLabel icon={Building2} color="orange">Business Identity</SectionLabel>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <FieldLabel>Business Name</FieldLabel>
                    <Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Example Café" />
                  </div>
                  <div>
                    <FieldLabel>Category Icon</FieldLabel>
                    <select
                      value={form.categoryIcon}
                      onChange={(e) => setMeta('categoryIcon', e.target.value)}
                      className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm font-medium"
                    >
                      {CATEGORY_ICONS.map((c) => (
                        <option key={c.value} value={c.value}>{c.value} {c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <FieldLabel hint="(shown under the business name in app)">Tagline</FieldLabel>
                  <Input
                    value={form.tagline}
                    onChange={(e) => setMeta('tagline', e.target.value)}
                    placeholder="South Indian coffee and tiffin"
                    maxLength={100}
                  />
                </div>
                <div>
                  <FieldLabel hint="(longer description shown below the hero)">About Your Business</FieldLabel>
                  <textarea
                    value={form.description}
                    onChange={(e) => setMeta('description', e.target.value)}
                    placeholder="Tell customers what makes your place special…"
                    rows={3}
                    maxLength={500}
                    className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                </div>
                <div>
                  <FieldLabel hint="(logo shown in app thumbnail)">Logo URL</FieldLabel>
                  <Input
                    value={form.logoUrl}
                    onChange={(e) => setMeta('logoUrl', e.target.value)}
                    placeholder="https://example.com/logo.png"
                  />
                </div>
              </CardContent>
            </Card>

            {/* ── 2. PHOTOS ── */}
            <Card className="rounded-2xl border-slate-200 shadow-xs">
              <CardHeader className="pb-3">
                <SectionLabel icon={Camera} color="purple">Business Photos</SectionLabel>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-xs text-slate-500">
                  Add up to 10 photos. The first photo is the cover shown in the app. Drag to reorder. Use real photo URLs or upload from your device.
                </p>

                {/* Photo grid */}
                {form.coverPhotos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {form.coverPhotos.map((url, idx) => (
                      <PhotoCard key={idx} url={url} index={idx} onRemove={() => removePhoto(idx)} />
                    ))}
                  </div>
                )}

                {/* Add by URL */}
                <div className="flex gap-2">
                  <Input
                    value={photoInput}
                    onChange={(e) => setPhotoInput(e.target.value)}
                    placeholder="Paste photo URL (https://…) or upload ↓"
                    onKeyDown={(e) => e.key === 'Enter' && addPhoto(photoInput)}
                    className="flex-1"
                    disabled={form.coverPhotos.length >= 10}
                  />
                  <Button
                    variant="outline"
                    onClick={() => addPhoto(photoInput)}
                    disabled={!photoInput.trim() || form.coverPhotos.length >= 10}
                    className="text-xs gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add URL
                  </Button>
                </div>

                {/* Upload from device */}
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handleFilePick}
                  />
                  <Button
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={form.coverPhotos.length >= 10}
                    className="text-xs gap-1.5 border-dashed border-slate-300 w-full"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload from device
                  </Button>
                </div>
                {form.coverPhotos.length >= 10 && (
                  <p className="text-xs text-amber-600 font-medium">Maximum 10 photos reached.</p>
                )}
              </CardContent>
            </Card>

            {/* ── 3. LOCATION ── */}
            <Card className="rounded-2xl border-slate-200 shadow-xs">
              <CardHeader className="pb-3">
                <SectionLabel icon={MapPin} color="blue">Location</SectionLabel>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <FieldLabel>Address Line 1</FieldLabel>
                  <Input
                    value={form.addressLine1}
                    onChange={(e) => set('addressLine1', e.target.value)}
                    placeholder="Near KIIT Road, Patia"
                  />
                </div>
                <div>
                  <FieldLabel hint="(optional)">Address Line 2</FieldLabel>
                  <Input
                    value={form.addressLine2}
                    onChange={(e) => set('addressLine2', e.target.value)}
                    placeholder="Ground Floor, Shop 4"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <FieldLabel>City</FieldLabel>
                    <Input value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="Bhubaneswar" />
                  </div>
                  <div>
                    <FieldLabel>State</FieldLabel>
                    <Input value={form.state} onChange={(e) => set('state', e.target.value)} placeholder="Odisha" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <FieldLabel>Postal Code</FieldLabel>
                    <Input value={form.postalCode} onChange={(e) => set('postalCode', e.target.value)} placeholder="751024" />
                  </div>
                  <div>
                    <FieldLabel>Phone</FieldLabel>
                    <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91 98765 43210" />
                  </div>
                </div>

                {/* GPS coordinates */}
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-blue-500" />
                    GPS Coordinates
                    <span className="font-normal text-slate-400">(used for map pin and "Getting there" in app)</span>
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <FieldLabel>Latitude</FieldLabel>
                      <Input
                        type="number"
                        step="0.0000001"
                        value={form.latitude}
                        onChange={(e) => set('latitude', e.target.value)}
                        placeholder="20.3539"
                      />
                    </div>
                    <div>
                      <FieldLabel>Longitude</FieldLabel>
                      <Input
                        type="number"
                        step="0.0000001"
                        value={form.longitude}
                        onChange={(e) => set('longitude', e.target.value)}
                        placeholder="85.8203"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-2">
                    Tip: Open <a href="https://maps.google.com" target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">Google Maps</a>, right-click your location, and copy the coordinates.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* ── 4. OPENING HOURS ── */}
            <Card className="rounded-2xl border-slate-200 shadow-xs">
              <CardHeader className="pb-3">
                <SectionLabel icon={Clock} color="emerald">Opening Hours</SectionLabel>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {DAYS.map((day, i) => {
                    const h = form.openingHours[day] || { open: '07:00', close: '23:00', closed: false };
                    return (
                      <div key={day} className="flex items-center gap-3">
                        <span className="text-xs font-bold text-slate-600 w-10">{DAY_SHORT[i]}</span>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!h.closed}
                            onChange={(e) => setHours(day, 'closed', !e.target.checked)}
                            className="rounded"
                          />
                          <span className="text-xs text-slate-500">{h.closed ? 'Closed' : 'Open'}</span>
                        </label>
                        {!h.closed && (
                          <div className="flex items-center gap-1.5 flex-1">
                            <input
                              type="time"
                              value={h.open}
                              onChange={(e) => setHours(day, 'open', e.target.value)}
                              className="text-xs border border-slate-200 rounded px-2 py-1 bg-white flex-1"
                            />
                            <span className="text-xs text-slate-400">–</span>
                            <input
                              type="time"
                              value={h.close}
                              onChange={(e) => setHours(day, 'close', e.target.value)}
                              className="text-xs border border-slate-200 rounded px-2 py-1 bg-white flex-1"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Quick fill */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                  <span className="text-xs text-slate-500 font-medium self-center">Quick fill:</span>
                  {[
                    { label: 'All 7am–11pm', open: '07:00', close: '23:00' },
                    { label: 'Mon–Sat 9am–9pm', open: '09:00', close: '21:00', skipSun: true },
                    { label: 'All 24h', open: '00:00', close: '23:59' },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      onClick={() => {
                        const updated = {};
                        DAYS.forEach((d, i) => {
                          updated[d] = {
                            open: preset.open,
                            close: preset.close,
                            closed: preset.skipSun && i === 6,
                          };
                        });
                        setForm((f) => ({ ...f, openingHours: updated }));
                      }}
                      className="text-xs px-2 py-1 rounded-lg bg-slate-100 hover:bg-orange-100 hover:text-orange-700 font-medium transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* ── 5. CONTACT & CHAT ── */}
            <Card className="rounded-2xl border-slate-200 shadow-xs">
              <CardHeader className="pb-3">
                <SectionLabel icon={MessageSquare} color="blue">Contact & Chat</SectionLabel>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="checkbox"
                    id="replyInChat"
                    checked={form.replyInChat}
                    onChange={(e) => setMeta('replyInChat', e.target.checked)}
                    className="rounded w-4 h-4"
                  />
                  <label htmlFor="replyInChat" className="cursor-pointer">
                    <div className="text-sm font-bold text-slate-800">Replies in HeyLane Chat</div>
                    <div className="text-xs text-slate-500">
                      Customers will see a "Message" button on your page. Disable to hide it.
                    </div>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <FieldLabel>Website</FieldLabel>
                    <div className="flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <Input
                        value={form.website}
                        onChange={(e) => setMeta('website', e.target.value)}
                        placeholder="https://yoursite.in"
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <div>
                    <FieldLabel>Instagram</FieldLabel>
                    <div className="flex items-center gap-1.5">
                      <Instagram className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <Input
                        value={form.instagram}
                        onChange={(e) => setMeta('instagram', e.target.value)}
                        placeholder="@yourhandle"
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <div>
                    <FieldLabel>Facebook</FieldLabel>
                    <div className="flex items-center gap-1.5">
                      <Facebook className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <Input
                        value={form.facebook}
                        onChange={(e) => setMeta('facebook', e.target.value)}
                        placeholder="facebook.com/yourpage"
                        className="flex-1"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* ── 6. VIBE TAGS ── */}
            <Card className="rounded-2xl border-slate-200 shadow-xs">
              <CardHeader className="pb-3">
                <SectionLabel icon={Tag} color="purple">Vibe Tags</SectionLabel>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-500 mb-3">
                  Tags help customers discover your place. Select all that apply.
                </p>
                <div className="flex flex-wrap gap-2">
                  {VIBE_TAGS.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => toggleTag(tag)}
                      className={`text-xs px-3 py-1.5 rounded-full font-medium border transition-all ${
                        form.tags.includes(tag)
                          ? 'bg-purple-600 border-purple-600 text-white shadow-sm'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-purple-400 hover:text-purple-700'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* ── 7. FEATURED CONTENT ── */}
            <Card className="rounded-2xl border-slate-200 shadow-xs">
              <CardHeader className="pb-3">
                <SectionLabel icon={Sparkles} color="amber">Featured Content</SectionLabel>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Featured quote */}
                <div>
                  <FieldLabel hint="(a customer quote shown prominently on your page)">Featured Quote</FieldLabel>
                  <div className="relative">
                    <Quote className="absolute left-3 top-3 w-4 h-4 text-amber-400" />
                    <textarea
                      value={form.featuredQuote}
                      onChange={(e) => setMeta('featuredQuote', e.target.value)}
                      placeholder="Quiet before 10, and the filter coffee is the reason I go."
                      rows={2}
                      maxLength={200}
                      className="w-full pl-9 pr-3 py-2 rounded-md border border-input bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                </div>

                {/* Featured offer */}
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                    <Ticket className="w-3.5 h-3.5 text-amber-500" />
                    Featured Offer
                    <span className="font-normal text-slate-400">(the yellow offer card shown on your page)</span>
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <FieldLabel>Price</FieldLabel>
                      <Input
                        value={form.offerPrice}
                        onChange={(e) => setMeta('offerPrice', e.target.value)}
                        placeholder="₹99"
                      />
                    </div>
                    <div className="col-span-2">
                      <FieldLabel>Offer Description</FieldLabel>
                      <Input
                        value={form.offerText}
                        onChange={(e) => setMeta('offerText', e.target.value)}
                        placeholder="2 filter coffees before 10 am"
                        maxLength={80}
                      />
                    </div>
                  </div>
                  {(form.offerPrice || form.offerText) && (
                    <div className="mt-3 bg-amber-400 rounded-xl p-3 flex items-center gap-3">
                      <div className="border-r border-amber-500 pr-3">
                        <div className="text-lg font-black text-slate-900">{form.offerPrice || '₹?'}</div>
                        <div className="text-[10px] font-bold text-slate-700">OFFER</div>
                      </div>
                      <div className="text-sm font-semibold text-slate-900">{form.offerText || 'Offer description'}</div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

          </div>{/* end left col */}

          {/* ── RIGHT: live preview ── */}
          {showPreview && (
            <div className="lg:col-span-1">
              <div className="sticky top-6">
                <div className="mb-3 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-bold text-slate-700">App Preview</span>
                  <span className="text-xs text-slate-400">(live as you type)</span>
                </div>
                <AppPreview data={form} />
                <p className="text-xs text-slate-400 text-center mt-3">
                  Approximate preview — actual app rendering may vary
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
