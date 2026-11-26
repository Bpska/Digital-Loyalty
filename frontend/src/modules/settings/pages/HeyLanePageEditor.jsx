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
import { useNavigate } from 'react-router-dom';
import {
  Camera, MapPin, Clock, Phone, MessageSquare, Tag, Quote,
  Plus, Trash2, Save, CheckCircle2, AlertCircle, Eye, EyeOff,
  Globe, Instagram, Facebook, Loader2, Upload, X, ChevronDown,
  Image, Ticket, Star, Building2, Sparkles, GripVertical, LogIn
} from 'lucide-react';
import PageHeader from '@/shared/components/ui/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { httpClient, safeApiCall, safeErrorMessage } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { vibeApi, EMPTY_VIBE_DATA } from '@/modules/marketing/api/vibeApi';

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
  const firstPhoto = data.coverPhotos?.[0] || 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80';
  const openTill = data.openingHours?.Monday?.close || '11 pm';

  return (
    <div className="bg-[#FAF7F2] rounded-3xl border border-slate-200 shadow-xl overflow-hidden max-w-[340px] mx-auto text-[#1E293B]">
      {/* ── TOP HERO HEADER (Matches User Screenshot 1) ── */}
      <div className="relative h-64 bg-slate-800 overflow-hidden">
        <img src={firstPhoto} alt="Cover" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/40" />
        
        {/* Top Floating Glass Buttons */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <div className="w-9 h-9 rounded-full bg-white/25 backdrop-blur-md flex items-center justify-center text-white text-sm">
            ‹
          </div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-white/25 backdrop-blur-md flex items-center justify-center text-white text-xs">
              ↗
            </div>
            <div className="w-9 h-9 rounded-full bg-white/25 backdrop-blur-md flex items-center justify-center text-amber-400 text-xs">
              ★
            </div>
          </div>
        </div>

        {/* Hero Title & Category Eyebrow */}
        <div className="absolute bottom-6 left-4 right-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-semibold text-white mb-1.5">
            <span>{data.categoryIcon || '☕'}</span>
            <span className="uppercase tracking-wider">{data.category || 'CAFÉ'} · {data.city?.toUpperCase() || 'PATIA'}</span>
          </div>
          <div className="text-white font-extrabold text-2xl leading-tight drop-shadow-sm">
            {data.name || 'Example Café'}
          </div>
          <div className="text-white/80 text-xs mt-1 font-medium">
            {data.tagline || 'South Indian coffee and tiffin'}
          </div>
        </div>

        {/* Photo dots */}
        <div className="absolute bottom-2 right-4 flex items-center gap-1">
          <span className="w-3.5 h-1 rounded-full bg-white" />
          <span className="w-1.5 h-1 rounded-full bg-white/40" />
          <span className="w-1.5 h-1 rounded-full bg-white/40" />
        </div>
      </div>

      {/* ── QUICK FACTS OVERLAP STRIP (Matches Screenshot 1) ── */}
      <div className="relative -mt-4 mx-4 bg-white rounded-2xl shadow-md border border-slate-100 p-3 grid grid-cols-3 divide-x divide-slate-100 text-center">
        <div className="px-1">
          <div className="text-xs font-black text-slate-800 flex items-center justify-center gap-1">
            <span>🚗</span> 8 min
          </div>
          <div className="text-[10px] text-slate-400 font-medium mt-0.5">650 m walk</div>
        </div>
        <div className="px-1">
          <div className="text-xs font-black text-emerald-600 flex items-center justify-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" /> Open
          </div>
          <div className="text-[10px] text-slate-400 font-medium mt-0.5">till {openTill}</div>
        </div>
        <div className="px-1">
          <div className="text-xs font-black text-amber-600 flex items-center justify-center gap-1">
            <span>🎟</span> 640
          </div>
          <div className="text-[10px] text-slate-400 font-medium mt-0.5">your points</div>
        </div>
      </div>

      {/* ── FEATURED QUOTE HIGHLIGHT (Matches Screenshot 1) ── */}
      <div className="p-4 pt-5">
        <div className="text-amber-500 text-2xl font-serif font-black leading-none mb-1">“</div>
        <div className="text-sm font-bold text-slate-800 leading-snug">
          {data.featuredQuote || 'Quiet before 10, and the filter coffee is the reason I go.'}
        </div>
        <div className="mt-3 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-emerald-950 text-white font-bold text-[10px] flex items-center justify-center">
            AR
          </div>
          <div>
            <div className="text-xs font-bold text-slate-800">Ananya</div>
            <div className="text-[10px] text-slate-400">your contact · 2 weeks ago</div>
          </div>
        </div>
      </div>

      {/* ── LOYALTY PASS CARD WHEEL (Matches Screenshot 2) ── */}
      <div className="mx-4 my-2 p-4 rounded-2xl bg-[#09352A] text-white relative overflow-hidden shadow-inner">
        <div className="flex justify-between items-start">
          <div>
            <div className="text-[9px] font-bold tracking-widest uppercase text-emerald-200/80">BUILDING UP</div>
            <div className="text-3xl font-black tracking-tight mt-0.5">640</div>
            <div className="text-[10px] text-emerald-100/70">of 1,000 points</div>
          </div>
          {/* Circular Wheel Graphic */}
          <div className="w-16 h-16 rounded-full border-2 border-amber-400/30 flex items-center justify-center relative">
            <div className="w-8 h-8 rounded-full bg-amber-400/20 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-amber-400" />
            </div>
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-emerald-700/60 flex justify-between items-baseline text-[11px]">
          <div>
            <span className="text-emerald-300 font-bold uppercase text-[9px] block">BENEFIT</span>
            <span className="font-bold">10% off eligible bills</span>
          </div>
          <span className="text-emerald-200/80 font-medium text-[10px]">360 to go</span>
        </div>
      </div>
      <div className="px-5 text-[10px] text-slate-500 leading-relaxed">
        Every bill here lights up more of the wheel. At 1,000 points, start the pass: 10% off eligible bills for 12 months, on bills over ₹300.
      </div>

      {/* ── YELLOW TICKET OFFER (Matches Screenshot 2) ── */}
      <div className="mx-4 my-3 bg-[#FBBF24] rounded-2xl p-3 flex items-center shadow-sm">
        <div className="border-r border-dashed border-amber-600/40 pr-3 text-center">
          <div className="text-base font-black text-slate-900">{data.offerPrice || '₹99'}</div>
          <div className="text-[9px] font-bold text-slate-800 tracking-wider">OFFER</div>
        </div>
        <div className="pl-3">
          <div className="text-xs font-bold text-slate-900 leading-tight">
            {data.offerText || '2 filter coffees before 10 am'}
          </div>
          <div className="text-[10px] text-slate-700 font-medium mt-0.5">
            Weekdays · from this place · Sample
          </div>
        </div>
      </div>

      {/* ── GETTING THERE / LOCATION SECTION (Matches Screenshot 2) ── */}
      <div className="p-4 space-y-3">
        <div className="text-sm font-bold text-slate-900">Getting there</div>
        <div className="relative h-28 rounded-2xl overflow-hidden bg-amber-100 border border-slate-200">
          <img
            src="/assets/maps/map-day.webp"
            alt="Map Preview"
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = 'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=600&q=80';
            }}
          />
          <div className="absolute bottom-2 right-2 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-800 shadow-sm">
            8 min walk
          </div>
        </div>

        {/* Details list */}
        <div className="space-y-2.5 pt-1 text-xs text-slate-700">
          <div className="flex items-center justify-between py-1 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-medium">Today</span>
            </div>
            <span className="font-bold text-emerald-700">7:00 am – {openTill}</span>
          </div>

          <div className="flex items-center justify-between py-1 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-medium truncate max-w-[190px]">
                {[data.addressLine1, data.city].filter(Boolean).join(', ') || 'Near KIIT Road, Patia, Bhubaneswar'}
              </span>
            </div>
            <span className="text-slate-400">📄</span>
          </div>

          {data.replyInChat && (
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-medium">Replies in HeyLane Chat</span>
              </div>
              <span className="font-bold text-emerald-700 text-xs">Message</span>
            </div>
          )}
        </div>
      </div>

      {/* ── BOTTOM FLOATING ACTION DOCK (Matches Screenshot 1 & 2) ── */}
      <div className="p-3 bg-white/80 backdrop-blur-md border-t border-slate-100 flex items-center gap-2">
        <div className="flex-1 bg-[#095D40] hover:bg-[#074b33] text-white text-xs font-bold py-3 rounded-full flex items-center justify-center gap-2 shadow-sm">
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Message {data.name || 'Example Café'}</span>
        </div>
        <div className="w-11 h-11 rounded-full bg-[#09352A] text-amber-400 flex items-center justify-center font-bold text-sm shadow-sm">
          ↗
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
  const [activeSection, setActiveSection] = useState('identity');
  const [vibeData, setVibeData] = useState(EMPTY_VIBE_DATA);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const showToast = useCallback((type, message, action) => {
    setToast({ type, message, action });
    if (!action) setTimeout(() => setToast(null), 4000);
  }, []);

  const { user } = useAuthStore();
  const activeBranchFromStore = useMockSessionStore((s) => s.getActiveBranch?.());

  useEffect(() => {
    const bizId = user?.businessId || activeBranchFromStore?.businessId;
    vibeApi
      .getVibeOverview(bizId)
      .then((res) => {
        const data = res?.data || res;
        if (data && typeof data === 'object') {
          setVibeData({
            overallScore: data.overallScore ?? 0.0,
            totalReviews: data.totalReviews ?? (data.reviews?.length ?? 0),
            recommendationRate: data.recommendationRate ?? 0,
            breakdown: data.breakdown || EMPTY_VIBE_DATA.breakdown,
            popularVibeTags: data.popularVibeTags || [],
            reviews: data.reviews || [],
          });
        }
      })
      .catch(() => {});
  }, [user?.businessId, activeBranchFromStore?.businessId]);

  // Redirect to login when session expires globally
  useEffect(() => {
    const onExpired = () => {
      showToast('error', 'Your session has expired. Please log in again.', {
        label: 'Log in',
        onClick: () => navigate('/login'),
      });
    };
    window.addEventListener('auth:session-expired', onExpired);
    return () => window.removeEventListener('auth:session-expired', onExpired);
  }, [navigate, showToast]);

  // ── Load primary branch ────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const branches = await httpClient.get('/branches');
        const branchList = Array.isArray(branches) ? branches : (branches?.data || []);
        const primary =
          branchList.find((b) => b.isPrimary) ||
          branchList[0] ||
          activeBranchFromStore;

        if (primary && primary.id) {
          setBranchId(primary.id);
          const meta = primary.metadata || {};
          const isGenericBranchName =
            !primary.name ||
            ['main branch', 'primary branch', 'default branch'].includes(primary.name.trim().toLowerCase());
          const resolvedCafeName =
            meta.storefrontName ||
            (!isGenericBranchName ? primary.name : null) ||
            user?.business?.name ||
            'My Café';
          setForm({
            name: resolvedCafeName,
            phone: primary.phone || user?.phone || '',
            addressLine1: primary.addressLine1 || 'Near KIIT Road',
            addressLine2: primary.addressLine2 || '',
            city: primary.city || 'Patia, Bhubaneswar',
            state: primary.state || 'Odisha',
            postalCode: primary.postalCode || '751024',
            latitude: primary.latitude?.toString() || '20.3533',
            longitude: primary.longitude?.toString() || '85.8266',
            tagline: meta.tagline || 'South Indian coffee and tiffin',
            description: meta.description || 'Neighborhood favorite for authentic filter coffee, freshly brewed brews and hot snacks.',
            logoUrl: meta.logoUrl || '',
            coverPhotos: Array.isArray(meta.coverPhotos) && meta.coverPhotos.length > 0 ? meta.coverPhotos : [
              'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80'
            ],
            openingHours: meta.openingHours || defaultHours(),
            website: meta.website || '',
            instagram: meta.instagram || '',
            facebook: meta.facebook || '',
            tags: Array.isArray(meta.tags) && meta.tags.length > 0 ? meta.tags : ['Filter coffee', 'Quiet before 10', 'WiFi available'],
            featuredQuote: meta.featuredQuote || 'Quiet before 10, and the filter coffee is the reason I go.',
            replyInChat: meta.replyInChat !== undefined ? meta.replyInChat : true,
            offerText: meta.offerText || '2 filter coffees before 10 am',
            offerPrice: meta.offerPrice || '₹99',
            categoryIcon: meta.categoryIcon || '☕',
          });
        } else {
          // Graceful fallback to user business details so page works even if no branch was pre-provisioned
          setForm((f) => ({
            ...f,
            name: user?.business?.name || 'Example Café',
            phone: user?.phone || '',
            city: 'Patia, Bhubaneswar',
            tagline: 'South Indian coffee and tiffin',
            featuredQuote: 'Quiet before 10, and the filter coffee is the reason I go.',
            offerText: '2 filter coffees before 10 am',
            offerPrice: '₹99',
            coverPhotos: [
              'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80'
            ]
          }));
        }
      } catch (err) {
        const status = err?.statusCode || err?.response?.status || err?.status;
        if (status === 401 || err?.isAuthError) {
          showToast('error', 'Your session has expired. Please log in again.', {
            label: 'Log in',
            onClick: () => navigate('/login'),
          });
        } else {
          console.warn('HeyLane page initial load:', err);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [user, activeBranchFromStore, navigate, showToast]);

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

  // Helper to downscale and compress images before uploading
  const compressImage = (file, maxWidth = 1200, quality = 0.82) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => resolve(e.target.result);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  };

  // File picker → optimized data URL
  const handleFilePick = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    
    for (const file of files) {
      const optimizedUrl = await compressImage(file);
      if (optimizedUrl) {
        setForm((f) => ({ ...f, coverPhotos: [...f.coverPhotos, optimizedUrl] }));
      }
    }
    e.target.value = '';
  };

  // ── Save ───────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true);
    try {
      // Normalize phone to E.164 for backend validation
      let phone = (form.phone || '').replace(/[\s\-()]/g, '');
      if (phone && !phone.startsWith('+')) {
        phone = phone.startsWith('91') && phone.length === 12 ? `+${phone}` : `+91${phone}`;
      }

      // Strip data-URL photos (too large for JSON column) — keep only real URLs
      const safePhotos = form.coverPhotos.filter((p) => !p.startsWith('data:'));
      const droppedCount = form.coverPhotos.length - safePhotos.length;
      if (droppedCount > 0) {
        showToast('info', `${droppedCount} uploaded photo(s) skipped — use image URLs instead of file uploads for now.`);
      }

      const cleanCafeName = form.name.trim() || user?.business?.name || 'My Café';
      const payload = {
        name: cleanCafeName,
        phone: phone.length >= 10 ? phone : undefined,
        addressLine1: form.addressLine1.trim() || 'Near KIIT Road',
        addressLine2: form.addressLine2 || undefined,
        city: form.city.trim() || 'Patia, Bhubaneswar',
        state: form.state.trim() || 'Odisha',
        postalCode: form.postalCode.trim() || '751024',
        latitude: form.latitude ? parseFloat(form.latitude) : 20.3533,
        longitude: form.longitude ? parseFloat(form.longitude) : 85.8266,
        metadata: {
          storefrontName: cleanCafeName,
          tagline: form.tagline,
          description: form.description,
          logoUrl: form.logoUrl,
          coverPhotos: safePhotos,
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

      if (branchId) {
        await httpClient.patch(`/branches/${branchId}`, payload);
      } else {
        // Automatically create initial primary branch if one didn't exist yet
        const createRes = await httpClient.post('/branches', {
          ...payload,
          code: 'MAIN',
          isPrimary: true,
        });
        const createdId = createRes?.id || createRes?.data?.id;
        if (createdId) setBranchId(createdId);
      }
      if (cleanCafeName.length >= 2) {
        try {
          await httpClient.patch('/tenancy/current', { name: cleanCafeName });
          await useAuthStore.getState().fetchCurrentUser?.();
        } catch (_) {}
      }
      window.dispatchEvent(new CustomEvent('heylane_business_updated', { detail: { name: cleanCafeName } }));
      showToast('success', 'Your HeyLane page has been updated! Changes will appear in the app.');
    } catch (err) {
      const status = err?.statusCode || err?.response?.status || err?.status;
      if (status === 401 || err?.isAuthError || err?.code === 'HL-AUTH-002') {
        showToast('error', 'Your session has expired. Please log in again to save.', {
          label: 'Log in',
          onClick: () => navigate('/login'),
        });
      } else {
        const validationErrors = err?.response?.data?.message;
        const msg = Array.isArray(validationErrors)
          ? validationErrors.join(', ')
          : safeErrorMessage(err, 'Save failed. Please try again.');
        showToast('error', `Could not save: ${msg}`);
      }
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
            <span className="flex-1">{toast.message}</span>
            {toast.action && (
              <button
                onClick={toast.action.onClick}
                className={`ml-2 flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                  toast.type === 'success'
                    ? 'border-emerald-400 hover:bg-emerald-100'
                    : 'border-red-400 hover:bg-red-100'
                }`}
              >
                <LogIn className="w-3 h-3" />
                {toast.action.label}
              </button>
            )}
            {!toast.action && (
              <button
                onClick={() => setToast(null)}
                className="ml-auto text-current opacity-50 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-5">
        {/* Section Tabs */}
        <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-2xl p-2 shadow-xs">
          {[
            { id: 'identity', label: 'Identity', icon: Building2 },
            { id: 'photos', label: 'Photos', icon: Camera },
            { id: 'location', label: 'Location', icon: MapPin },
            { id: 'hours', label: 'Hours', icon: Clock },
            { id: 'contact', label: 'Contact', icon: MessageSquare },
            { id: 'vibe', label: 'Vibe & Offers', icon: Sparkles },
            { id: 'preview', label: 'Preview & Lane Vibe', icon: Eye },
          ].map(({ id, label, icon: TabIcon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSection(id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <TabIcon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className={`grid gap-6 ${showPreview && activeSection !== 'preview' ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'}`}>
          {/* ── LEFT: editor ── */}
          <div className={`space-y-6 ${showPreview && activeSection !== 'preview' ? 'lg:col-span-2' : ''}`}>

            {/* ── 1. BUSINESS IDENTITY ── */}
            {activeSection === 'identity' && (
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
            )}

            {/* ── 2. PHOTOS ── */}
            {activeSection === 'photos' && (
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
            )}

            {/* ── 3. LOCATION ── */}
            {activeSection === 'location' && (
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
            )}

            {/* ── 4. OPENING HOURS ── */}
            {activeSection === 'hours' && (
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
            )}

            {/* ── 5. CONTACT & CHAT ── */}
            {activeSection === 'contact' && (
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
            )}

            {/* ── 6. VIBE TAGS & FEATURED CONTENT ── */}
            {activeSection === 'vibe' && (
            <>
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
            </>
            )}

            {/* ── 7. FULL PREVIEW & LANE VIBE ── */}
            {activeSection === 'preview' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Eye className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-bold text-slate-700">HeyLane App Preview</span>
                  </div>
                  <AppPreview data={form} />
                </div>

                <div className="lg:col-span-7 space-y-4">
                  <Card className="rounded-2xl border-slate-200 shadow-xs overflow-hidden">
                    <div className="bg-gradient-to-r from-[#012a1d] via-[#023323] to-[#03492f] p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
                          <Sparkles className="w-5 h-5 text-emerald-300" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            Live in Application
                          </span>
                          <h3 className="text-base font-black">Lane Vibe™ Reputation & Ambience</h3>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/lane-vibe')}
                        className="px-3.5 py-2 rounded-xl bg-white text-[#023323] hover:bg-emerald-50 text-xs font-bold self-start sm:self-center"
                      >
                        Open Full Lane Vibe →
                      </button>
                    </div>

                    <CardContent className="p-5 space-y-5">
                      <div className="grid grid-cols-3 gap-3">
                        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-center">
                          <div className="text-2xl font-black text-slate-900">
                            {Number(vibeData.overallScore || 0).toFixed(1)}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-500 flex items-center justify-center gap-1 mt-0.5">
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                            Vibe Score
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-center">
                          <div className="text-2xl font-black text-emerald-700">
                            {vibeData.recommendationRate || 0}%
                          </div>
                          <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                            Recommend
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-center">
                          <div className="text-2xl font-black text-slate-900">
                            {vibeData.totalReviews || 0}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                            Guest Reviews
                          </div>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-bold text-slate-700 mb-2">Active Vibe Tags on Your Place</p>
                        {form.tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {form.tags.map((t) => (
                              <span key={t} className="text-xs px-2.5 py-1 rounded-full bg-purple-50 text-purple-800 border border-purple-200 font-semibold">
                                {t}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">No vibe tags selected yet. Add tags in the Vibe & Offers tab.</p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-bold text-slate-700 mb-2">Recent Lane Vibe Reviews</p>
                        {Array.isArray(vibeData.reviews) && vibeData.reviews.length > 0 ? (
                          <div className="space-y-2.5">
                            {vibeData.reviews.slice(0, 3).map((rev, i) => (
                              <div key={rev.id || i} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-slate-900">{rev.guestName || 'Guest'}</span>
                                  <span className="font-bold text-amber-600">★ {rev.rating || 5}</span>
                                </div>
                                {rev.comment && <p className="text-slate-600 mt-1">{rev.comment}</p>}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">No guest reviews recorded yet.</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

          </div>{/* end left col */}

          {/* ── RIGHT: live preview ── */}
          {showPreview && activeSection !== 'preview' && (
            <div className="lg:col-span-1">
              <div className="sticky top-6 space-y-4">
                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <Eye className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-bold text-slate-700">App Preview</span>
                    <span className="text-xs text-slate-400">(live as you type)</span>
                  </div>
                  <AppPreview data={form} />
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      Lane Vibe™ Pulse
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('/lane-vibe')}
                      className="text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      Open →
                    </button>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-black text-slate-900">★ {Number(vibeData.overallScore || 0).toFixed(1)}</span>
                    <span className="text-slate-500">{vibeData.totalReviews || 0} reviews</span>
                    <span className="text-emerald-700 font-semibold">{vibeData.recommendationRate || 0}% recommend</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
