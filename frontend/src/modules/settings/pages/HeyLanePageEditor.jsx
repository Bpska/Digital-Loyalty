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
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Camera, MapPin, Clock, Phone, MessageSquare,
  Plus, Trash2, Save, CheckCircle2, AlertCircle, Eye, EyeOff,
  Globe, Instagram, Facebook, Loader2, Upload, X, ChevronDown,
  Image, Star, Receipt, Building2, Sparkles, GripVertical, LogIn, Lock
} from 'lucide-react';
import PageHeader from '@/shared/components/ui/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { httpClient, safeErrorMessage, getImageUrl } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { vibeApi, EMPTY_VIBE_DATA } from '@/modules/marketing/api/vibeApi';
import BusinessHoursEditor from '../components/BusinessHoursEditor';
import BusinessTaxSettings from '../components/BusinessTaxSettings';
import { hotelProfileSource } from '../utils/hotelProfileSource';
import BusinessLocationPicker from '../components/BusinessLocationPicker';
import StorefrontAppPreview from '../components/StorefrontAppPreview';
import { branchProfilePatch, profileValidationMessage } from '../utils/branchProfilePatch';

// ─── Constants ───────────────────────────────────────────────────────────────

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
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
  hotelStarRating: '',
  hotelContactEmail: '',
  coverPhotos: [],
  highlightPhotos: [],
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
  checkInTime: '14:00',
  checkOutTime: '11:00',
  houseRules: '',
  cancellationPolicy: '',
  idRequirement: '',
  policies: [],
  facilities: [],
});

const getCategoryPolicyProfile = (rawCategory) => {
  const cat = String(rawCategory || '').toUpperCase();
  if (/HOTEL|STAY|RESORT|LODGE|HOSTEL|VILLA|PALACE/.test(cat)) {
    return {
      key: 'HOTEL',
      title: 'Hotel & Stay Policies',
      showTimings: true,
      cancellationLabel: 'Cancellation & Refund Policy',
      cancellationPlaceholder: 'Free cancellation up to 24 hrs before check-in',
      secondaryLabel: 'ID & Check-in Requirement',
      secondaryPlaceholder: 'Valid Govt ID (Aadhaar / Passport) required at check-in',
      rulesLabel: 'House Rules & Guest Policies',
      rulesPlaceholder: 'Quiet hours after 10 PM.\nPets allowed on prior request.\nUnmarried couples allowed with valid ID.',
      presets: [
        { title: 'Early Check-In', description: 'Subject to room availability; nominal charges may apply.' },
        { title: 'Extra Guest Policy', description: 'Children under 6 stay free with existing bedding.' },
        { title: 'Smoking Policy', description: 'Non-smoking rooms; designated smoking zone available.' },
      ],
    };
  }
  if (/CAFE|CAFÉ|COFFEE|BAKERY|TEA|RESTAURANT|DINING|FOOD|EATERY|BAR/.test(cat)) {
    return {
      key: 'CAFE',
      title: 'Café & Dining Policies',
      showTimings: false,
      cancellationLabel: 'Order Cancellation & Takeaway Policy',
      cancellationPlaceholder: 'Orders cannot be cancelled once kitchen preparation starts',
      secondaryLabel: 'Table Reservation & Seating Policy',
      secondaryPlaceholder: 'Reserved tables are held for 15 mins; walk-ins welcome',
      rulesLabel: 'Café Rules & Dining Guidelines',
      rulesPlaceholder: 'Outside food and beverages are not permitted.\nLaptops welcome during off-peak hours.\nAllergy info available on request.',
      presets: [
        { title: 'Outside Food', description: 'Outside food and beverages are not permitted inside the seating area.' },
        { title: 'Last Kitchen Order', description: 'Last order is accepted 30 minutes before closing time.' },
        { title: 'Pet Friendly Seating', description: 'Well-behaved pets are welcome in the outdoor seating area.' },
      ],
    };
  }
  if (/SALON|SPA|BEAUTY|PARLOUR|WELLNESS|BARBER/.test(cat)) {
    return {
      key: 'SALON',
      title: 'Salon & Appointment Policies',
      showTimings: false,
      cancellationLabel: 'Reschedule & Cancellation Policy',
      cancellationPlaceholder: 'Free reschedule up to 4 hours before appointment',
      secondaryLabel: 'Late Arrival Grace Period',
      secondaryPlaceholder: '15-minute grace period; late arrivals may be rescheduled',
      rulesLabel: 'Hygiene & Studio Guidelines',
      rulesPlaceholder: 'Patch test recommended 24 hrs prior for hair color services.\nSanitized tools used for every client.',
      presets: [
        { title: 'Patch Test', description: 'Recommended for first-time hair color or chemical treatments.' },
        { title: 'Hygiene Guarantee', description: 'All tools and stations are sterilized between appointments.' },
        { title: 'Service Redo Policy', description: 'Complimentary touch-up within 7 days if unsatisfied.' },
      ],
    };
  }
  if (/PHARMACY|MEDICAL|CLINIC|HOSPITAL|HEALTH|DOCTOR/.test(cat)) {
    return {
      key: 'PHARMACY',
      title: 'Pharmacy & Clinic Policies',
      showTimings: false,
      cancellationLabel: 'Return & Medicine Exchange Policy',
      cancellationPlaceholder: 'Unopened strips returnable within 7 days with original bill (no cold-chain returns)',
      secondaryLabel: 'Prescription (Rx) Requirement',
      secondaryPlaceholder: 'Valid doctor prescription mandatory for Schedule H/H1 medicines',
      rulesLabel: 'Patient & Dispensing Guidelines',
      rulesPlaceholder: 'Cold-chain & refrigerated medicines are non-returnable.\nGeneric equivalents offered only with patient consent.',
      presets: [
        { title: 'Prescription Verification', description: 'Schedule H & H1 medicines require a valid prescription.' },
        { title: 'Cold-Chain Items', description: 'Insulin and vaccines cannot be returned once dispensed.' },
        { title: 'Home Delivery', description: 'Express local delivery available for verified orders.' },
      ],
    };
  }
  return {
    key: 'RETAIL',
    title: 'Store & Shopping Policies',
    showTimings: false,
    cancellationLabel: 'Return & Refund Policy',
    cancellationPlaceholder: 'Easy 7-day return or exchange with original invoice and packaging',
    secondaryLabel: 'Delivery & Pickup Policy',
    secondaryPlaceholder: 'Same-day local delivery or instant store pickup available',
    rulesLabel: 'Store Guidelines & Terms',
    rulesPlaceholder: 'Please check items and expiry dates at billing counter.\nOriginal invoice required for warranty or exchange.',
    presets: [
      { title: 'Exchange Window', description: 'Unused items with tags can be exchanged within 7 days.' },
      { title: 'Invoice & Warranty', description: 'Keep your digital HeyLane bill for warranty claims.' },
      { title: 'Perishable Items', description: 'Fresh produce and dairy are eligible for same-day quality replacement.' },
    ],
  };
};

const FACILITY_PRESETS = [
  'Free WiFi',
  'Parking Available',
  '24/7 Front Desk',
  'Breakfast Included',
  'AC Rooms',
  'Room Service',
  'Power Backup',
  'CCTV Security',
  'Airport Shuttle',
  'Swimming Pool',
  'Pet Friendly',
  'Wheelchair Accessible',
];

const resolveAdminImg = (url) => (url ? getImageUrl(url) : '');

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
            src={resolveAdminImg(url)}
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

export default function HeyLanePageEditor() {
  const [form, setForm] = useState(emptyState());
  const [branchId, setBranchId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null); // { type: 'success'|'error', message }
  const [facilityInput, setFacilityInput] = useState('');
  const [registeredCategory, setRegisteredCategory] = useState('BUSINESS');
  const [registeredName, setRegisteredName] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [searchParams] = useSearchParams();
  const [showPreview, setShowPreview] = useState(() => searchParams.get('section') === 'preview');
  const [activeSection, setActiveSection] = useState(() => ['tax', 'preview', 'photos', 'hours', 'details'].includes(searchParams.get('section')) ? searchParams.get('section') : 'identity');
  const hasPreview = showPreview;
  const taxSettingsRef = useRef(null);
  useEffect(() => {
    const section = searchParams.get('section');
    if (['tax', 'preview', 'photos', 'hours', 'details'].includes(section)) setActiveSection(section);
    if (section === 'preview') setShowPreview(true);
  }, [searchParams]);
  const [vibeData, setVibeData] = useState(EMPTY_VIBE_DATA);
  const fileInputRef = useRef(null);
  const highlightFileInputRef = useRef(null);
  const logoFileInputRef = useRef(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const initialFormRef = useRef(null);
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
        let primary =
          branchList.find((b) => b.isPrimary) ||
          branchList[0] ||
          activeBranchFromStore;

        if (primary && /HOTEL|STAY|RESORT|LODGE|HOSTEL/i.test(primary.business?.category || user?.business?.category || user?.businessCategory || '')) {
          try {
            const response = await httpClient.get('/business/hotel/storefront');
            primary = hotelProfileSource(primary, response?.data ?? response);
          } catch (error) {
            if (error?.status !== 404 && error?.statusCode !== 404) showToast('error', 'Some existing hotel details could not load. Please refresh before changing hotel photos.');
          }
        }

        if (primary && primary.id) {
          setBranchId(primary.id);
          setRegisteredName(primary.business?.name || user?.business?.name || primary.name || '');
          setRegisteredCategory(
            primary.business?.category ||
            user?.business?.category ||
            user?.businessCategory ||
            'BUSINESS'
          );
          const meta = primary.metadata || {};
          const isGenericBranchName =
            !primary.name ||
            ['main branch', 'primary branch', 'default branch'].includes(primary.name.trim().toLowerCase());
          const resolvedCafeName =
            meta.storefrontName ||
            (!isGenericBranchName ? primary.name : null) ||
            user?.business?.name ||
            'My Café';
          const loadedForm = {
            name: resolvedCafeName,
            phone: primary.phone || user?.phone || '',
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
            hotelStarRating: meta.hotelStarRating ?? '',
            hotelContactEmail: meta.hotelContactEmail || '',
            coverPhotos: Array.isArray(meta.coverPhotos) ? meta.coverPhotos.filter(Boolean) : [],
            highlightPhotos: Array.isArray(meta.highlightPhotos) ? meta.highlightPhotos : [],
            openingHours: meta.openingHours || defaultHours(),
            website: meta.website || '',
            instagram: meta.instagram || '',
            facebook: meta.facebook || '',
            tags: Array.isArray(meta.tags) ? meta.tags : [],
            featuredQuote: meta.featuredQuote || '',
            replyInChat: meta.replyInChat !== undefined ? meta.replyInChat : true,
            offerText: meta.offerText || '',
            offerPrice: meta.offerPrice || '',
            categoryIcon: meta.categoryIcon || '🏨',
            checkInTime: meta.checkInTime || '',
            checkOutTime: meta.checkOutTime || '',
            houseRules: meta.houseRules || '',
            cancellationPolicy: meta.cancellationPolicy || '',
            idRequirement: meta.idRequirement || '',
            policies: Array.isArray(meta.policies) ? meta.policies : [],
            facilities: Array.isArray(meta.facilities) ? meta.facilities : [],
          };
          initialFormRef.current = loadedForm;
          setForm(loadedForm);
        } else {
          setRegisteredCategory(user?.business?.category || user?.businessCategory || 'BUSINESS');
          setRegisteredName(user?.business?.name || '');
          setForm((f) => ({
            ...f,
            name: user?.business?.name || '',
            phone: user?.phone || '',
            coverPhotos: []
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
  const updateLocation = useCallback((fields) => setForm((current) => ({ ...current, ...fields })), []);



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

  const uploadMediaDataUrl = async (dataUrl) => {
    const res = await httpClient.post('/branches/upload-media', { dataUrl });
    const uploadedUrl = res?.url || res?.data?.url;
    if (!uploadedUrl) throw new Error('Upload did not return a URL');
    return uploadedUrl;
  };

  // File picker → compress & upload to backend (/uploads/branches/...)
  const handleFilePick = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingMedia(true);
    try {
      for (const file of files) {
        const optimizedUrl = await compressImage(file);
        if (optimizedUrl) {
          const serverUrl = await uploadMediaDataUrl(optimizedUrl);
          setForm((f) => ({ ...f, coverPhotos: [...f.coverPhotos, serverUrl] }));
        }
      }
      showToast('success', 'Photo uploaded! Click Save Changes to publish.');
    } catch (err) {
      showToast('error', safeErrorMessage(err, 'Failed to upload image.'));
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleHighlightFilePick = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingMedia(true);
    try {
      for (const file of files) {
        const optimizedUrl = await compressImage(file);
        if (optimizedUrl) {
          const serverUrl = await uploadMediaDataUrl(optimizedUrl);
          setForm((f) => ({ ...f, highlightPhotos: [...(f.highlightPhotos || []), serverUrl] }));
        }
      }
      showToast('success', 'Highlight photo uploaded! Click Save Changes to publish.');
    } catch (err) {
      showToast('error', safeErrorMessage(err, 'Failed to upload highlight image.'));
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const toggleFacility = (item) =>
    setForm((f) => {
      const current = Array.isArray(f.facilities) ? f.facilities : [];
      return {
        ...f,
        facilities: current.includes(item) ? current.filter((x) => x !== item) : [...current, item],
      };
    });

  const addCustomFacility = () => {
    const trimmed = facilityInput.trim();
    if (!trimmed) return;
    setForm((f) => {
      const current = Array.isArray(f.facilities) ? f.facilities : [];
      if (current.includes(trimmed)) return f;
      return { ...f, facilities: [...current, trimmed] };
    });
    setFacilityInput('');
  };

  // ── Save ───────────────────────────────────────────────────────────────────
  const handleLogoPick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      showToast('error', 'Choose a PNG, JPG or WebP image up to 5 MB.'); return;
    }
    setUploadingLogo(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Could not read this image.'));
        reader.readAsDataURL(file);
      });
      const url = await uploadMediaDataUrl(dataUrl);
      setMeta('logoUrl', url);
      showToast('success', 'Logo uploaded. Save Changes to publish.');
    } catch (error) { showToast('error', safeErrorMessage(error, 'Could not upload the logo.')); }
    finally { setUploadingLogo(false); }
  };

  const handleSave = async () => {
    if (activeSection === 'tax') { await taxSettingsRef.current?.save(); return; }
    if (form.hotelContactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.hotelContactEmail.trim())) {
      showToast('error', 'Enter a valid hotel contact email.'); setActiveSection('identity'); return;
    }
    const invalidDay = DAYS.find((day) => {
      const hours = form.openingHours[day];
      return hours && !hours.closed && (!hours.open || !hours.close || hours.open === hours.close);
    });
    if (invalidDay) { showToast('error', `Set valid opening and closing times for ${invalidDay}.`); setActiveSection('hours'); return; }
    setSaving(true);
    try {
      // Normalize phone to E.164 for backend validation
      let phone = (form.phone || '').replace(/[\s\-()]/g, '');
      if (phone && !phone.startsWith('+')) {
        phone = phone.startsWith('91') && phone.length === 12 ? `+${phone}` : `+91${phone}`;
      }
      const validPhone = /^\+[1-9]\d{7,14}$/.test(phone) ? phone : undefined;

      // Upload any remaining data-URL photos to backend instead of dropping them
      const resolvedCovers = [];
      for (const p of form.coverPhotos || []) {
        if (typeof p === 'string' && p.startsWith('data:')) {
          resolvedCovers.push(await uploadMediaDataUrl(p));
        } else if (typeof p === 'string' && p.trim()) {
          resolvedCovers.push(p.trim());
        }
      }

      const resolvedHighlights = [];
      for (const h of form.highlightPhotos || []) {
        if (typeof h === 'string' && h.startsWith('data:')) {
          resolvedHighlights.push(await uploadMediaDataUrl(h));
        } else if (typeof h === 'string' && h.trim()) {
          resolvedHighlights.push(h.trim());
        }
      }

      const parsedLat = parseFloat(form.latitude);
      const parsedLng = parseFloat(form.longitude);
      const cleanCafeName = form.name.trim() || user?.business?.name || 'My Café';

      const payload = {
        ...(branchId ? {} : { name: cleanCafeName }),
        ...(validPhone ? { phone: validPhone } : {}),
        addressLine1: form.addressLine1.trim() || 'Not set',
        ...(form.addressLine2?.trim() ? { addressLine2: form.addressLine2.trim() } : {}),
        city: form.city.trim() || 'Not set',
        state: form.state.trim() || 'Not set',
        postalCode: (form.postalCode || '').trim().length >= 4 ? form.postalCode.trim() : '000000',
        ...(Number.isFinite(parsedLat) ? { latitude: parsedLat } : {}),
        ...(Number.isFinite(parsedLng) ? { longitude: parsedLng } : {}),
        metadata: {
          storefrontName: cleanCafeName,
          tagline: form.tagline,
          description: form.description,
          logoUrl: form.logoUrl,
          ...(/HOTEL|STAY|RESORT|LODGE|HOSTEL/i.test(registeredCategory) ? { hotelStarRating: form.hotelStarRating, hotelContactEmail: form.hotelContactEmail } : {}),
          coverPhotos: resolvedCovers,
          highlightPhotos: resolvedHighlights,
          facilities: Array.isArray(form.facilities) ? form.facilities : [],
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
          policySectionTitle: getCategoryPolicyProfile(registeredCategory || user?.businessCategory).title,
          policyCancellationLabel: getCategoryPolicyProfile(registeredCategory || user?.businessCategory).cancellationLabel,
          policySecondaryLabel: getCategoryPolicyProfile(registeredCategory || user?.businessCategory).secondaryLabel,
          checkInTime: getCategoryPolicyProfile(registeredCategory || user?.businessCategory).showTimings ? (form.checkInTime || '14:00') : '',
          checkOutTime: getCategoryPolicyProfile(registeredCategory || user?.businessCategory).showTimings ? (form.checkOutTime || '11:00') : '',
          houseRules: form.houseRules || '',
          cancellationPolicy: form.cancellationPolicy || '',
          idRequirement: form.idRequirement || '',
          policies: (Array.isArray(form.policies) ? form.policies : [])
            .map((p) => ({
              title: String(p?.title || '').trim(),
              description: String(p?.description || '').trim(),
            }))
            .filter((p) => p.title || p.description),
        },
      };

      setForm((f) => ({
        ...f,
        coverPhotos: resolvedCovers,
        highlightPhotos: resolvedHighlights,
      }));

      if (branchId) {
        await httpClient.patch(`/branches/${branchId}`, branchProfilePatch(payload, form, initialFormRef.current));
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
      initialFormRef.current = { ...form };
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
        const msg = profileValidationMessage(err, safeErrorMessage(err, 'Save failed. Please try again.'));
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
    <div className="cafe-discovery-page min-h-screen bg-slate-50/60 pb-24">
      <PageHeader
        title="My Business Profile"
        description="Everything customers see when they tap your business in the HeyLane app"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setShowPreview((v) => !v)}
              aria-expanded={showPreview}
              className="text-xs gap-1.5 border-slate-300"
            >
              {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPreview ? 'Hide' : 'Preview'}
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving || uploadingLogo || uploadingMedia}
              className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs gap-1.5"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save Changes
            </Button>
          </div>
        }
      />

      {/* Toast */}
      {toast && (
        <div className="owner-page-container max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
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

      <div className={`owner-page-container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 ${hasPreview ? 'grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:grid-rows-[auto_1fr]' : 'space-y-5'}`}>
        {/* Section Tabs */}
        <div data-profile-tabs className={`flex flex-wrap items-center gap-1 bg-white border border-slate-200 rounded-2xl p-2 shadow-xs ${hasPreview ? 'lg:col-span-8 lg:col-start-1 lg:row-start-1' : ''}`}>
          {[
            { id: 'identity', label: 'Business Identity', icon: Building2 },
            { id: 'photos', label: 'Photos', icon: Camera },

            { id: 'hours', label: 'Hours', icon: Clock },
            { id: 'contact', label: 'Contact', icon: MessageSquare },
            { id: 'tax', label: 'Tax & GST', icon: Receipt },
            { id: 'details', label: 'Facilities & Policies', icon: Building2 },

            { id: 'preview', label: 'Live App Preview', icon: Eye },
          ].map(({ id, label, icon: TabIcon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => { setActiveSection(id); if (id === 'preview') setShowPreview(true); }}
                className={`px-2.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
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

        <div className={hasPreview ? 'contents' : 'grid grid-cols-1 gap-6'}>
          {/* ── LEFT: editor ── */}
          <div className={activeSection === 'preview' ? 'contents' : `min-w-0 space-y-6 ${showPreview ? 'lg:col-span-8 lg:col-start-1 lg:row-start-2' : ''}`}>
            {activeSection === 'tax' && <BusinessTaxSettings ref={taxSettingsRef} category={registeredCategory} onSavingChange={setSaving} onMessage={showToast} />}

            {/* ── 1. BUSINESS IDENTITY ── */}
            {activeSection === 'identity' && (
            <Card className="rounded-2xl border-slate-200 shadow-xs">
              <CardHeader className="pb-3">
                <SectionLabel icon={Building2} color="orange">Business Identity</SectionLabel>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <FieldLabel>Business Name (Locked)</FieldLabel>
                    <div className="flex items-center gap-2 h-9 px-3 rounded-md border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-700">
                      <Lock className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                      <span className="truncate">{registeredName || form.name}</span>
                    </div>
                    <p className="text-[11px] text-amber-700 mt-1">
                      Name is set at registration and cannot be changed here. Contact Customer Support to request a change.
                    </p>
                  </div>
                  <div>
                    <FieldLabel>Registered Category (Locked)</FieldLabel>
                    <div className="flex items-center gap-2 h-9 px-3 rounded-md border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-700">
                      <Lock className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                      <span className="uppercase tracking-wide truncate">{registeredCategory}</span>
                    </div>
                    <p className="text-[11px] text-amber-700 mt-1">
                      Category is set once at registration and cannot be changed here. Contact Customer Support to request a change.
                    </p>
                  </div>
                </div>
                {/HOTEL|STAY|RESORT|LODGE|HOSTEL/i.test(registeredCategory) && <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div><FieldLabel>Hotel star category</FieldLabel><select aria-label="Hotel star category" value={form.hotelStarRating} onChange={(event) => setMeta('hotelStarRating', event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Not specified</option>{[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} star{rating === 1 ? '' : 's'}</option>)}</select></div>
                  <div><FieldLabel>Hotel contact email</FieldLabel><Input type="email" aria-label="Hotel contact email" value={form.hotelContactEmail} onChange={(event) => setMeta('hotelContactEmail', event.target.value)} placeholder="reservations@yourhotel.com" /></div>
                </div>}
                <div>
                  <FieldLabel>Display Icon</FieldLabel>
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
                <div>
                  <FieldLabel hint="(shown under the business name in app)">Tagline</FieldLabel>
                  <Input
                    value={form.tagline}
                    onChange={(e) => setMeta('tagline', e.target.value)}
                    placeholder="Tell customers what makes your business special"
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
                  <FieldLabel>Business Logo</FieldLabel>
                  <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                    {form.logoUrl ? <img src={resolveAdminImg(form.logoUrl)} alt="Business logo" className="h-20 w-20 rounded-xl border border-slate-200 bg-white object-contain" /> : <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-white text-slate-400"><Image className="h-8 w-8" /></div>}
                    <div className="space-y-2">
                      <input ref={logoFileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="Upload business logo" onChange={handleLogoPick} />
                      <Button type="button" variant="outline" disabled={uploadingLogo || saving} onClick={() => logoFileInputRef.current?.click()}>
                        {uploadingLogo ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}{uploadingLogo ? 'Uploading…' : form.logoUrl ? 'Change logo' : 'Upload from device'}
                      </Button>
                      <p className="text-sm text-slate-500">PNG, JPG or WebP, up to 5 MB. Save Changes to publish.</p>
                      {form.logoUrl && <button type="button" disabled={uploadingLogo || saving} onClick={() => setMeta('logoUrl', '')} className="text-sm font-semibold text-rose-600">Remove logo</button>}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            )}

            {activeSection === 'identity' && (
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

                <BusinessLocationPicker latitude={form.latitude} longitude={form.longitude} address={[form.addressLine1, form.city, form.state].filter(Boolean).join(', ')} onChange={updateLocation} />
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
                  Upload cover photos and highlight photos directly from your device below.
                </p>

                <section aria-label="Cover photos" className="space-y-3">
                  <FieldLabel hint="(up to 10 photos)">Cover Photos ({form.coverPhotos.length}/10)</FieldLabel>
                  <p className="text-xs text-slate-500">The first photo is the cover shown in the app. Use the arrows to reorder your cover photos.</p>
                {/* Photo grid with sequence controls */}
                {form.coverPhotos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {form.coverPhotos.map((url, idx) => (
                      <div key={idx} className="space-y-1">
                        <PhotoCard url={url} index={idx} onRemove={() => removePhoto(idx)} />
                        <div className="flex items-center justify-between px-1 text-[11px] text-slate-500">
                          <span className="font-semibold">Slide #{idx + 1}</span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                const next = [...form.coverPhotos];
                                [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                setForm((f) => ({ ...f, coverPhotos: next }));
                              }}
                              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-bold"
                              title="Move earlier"
                            >
                              ←
                            </button>
                            <button
                              type="button"
                              disabled={idx === form.coverPhotos.length - 1}
                              onClick={() => {
                                const next = [...form.coverPhotos];
                                [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                setForm((f) => ({ ...f, coverPhotos: next }));
                              }}
                              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-bold"
                              title="Move later"
                            >
                              →
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload from device */}
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    aria-label="Upload cover photos"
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
                    Upload Cover Photos from device
                  </Button>
                </div>
                {form.coverPhotos.length >= 10 && (
                  <p className="text-xs text-amber-600 font-medium">Maximum 10 photos reached.</p>
                )}
                </section>

                {/* Highlight Images Section */}
                <section aria-label="Highlight photos" className="pt-4 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <FieldLabel hint="(featured gallery images shown in your profile highlights)">
                      Highlight Photos ({(form.highlightPhotos || []).length})
                    </FieldLabel>
                  </div>
                  {(form.highlightPhotos || []).length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {form.highlightPhotos.map((url, hIdx) => (
                        <div key={hIdx} className="relative rounded-lg overflow-hidden border border-slate-200 h-20 bg-slate-50">
                          <img src={resolveAdminImg(url)} alt={`Highlight ${hIdx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                highlightPhotos: (f.highlightPhotos || []).filter((_, i) => i !== hIdx),
                              }))
                            }
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white text-[10px] flex items-center justify-center"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      aria-label="Upload highlight photos"
                      ref={highlightFileInputRef}
                      onChange={handleHighlightFilePick}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => highlightFileInputRef.current?.click()}
                      disabled={uploadingMedia}
                      className="text-xs gap-1.5 border-dashed border-slate-300 w-full"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingMedia ? 'Uploading…' : 'Upload Highlight Photos from device'}
                    </Button>
                  </div>
                </section>

              </CardContent>
            </Card>
            )}

            {/* ── 3. LOCATION ── */}
            {/* ── 4. OPENING HOURS ── */}
            {activeSection === 'hours' && <BusinessHoursEditor hours={form.openingHours} onChange={(hours) => setMeta('openingHours', hours)} />}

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

            {activeSection === 'details' && (
            <>
            <Card className="rounded-2xl border-slate-200 shadow-xs">
              <CardHeader className="pb-3"><SectionLabel icon={Building2} color="emerald">Facilities & Policies</SectionLabel></CardHeader>
              <CardContent className="space-y-5">
                {/* Services & Facilities Provided */}
                <div className="pt-3 mt-3 border-t border-slate-100 space-y-3">
                  <p className="text-xs font-bold text-slate-700">
                    Services & Facilities Provided
                    <span className="ml-1.5 font-normal text-slate-400">(shown as boxes on your app profile)</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {FACILITY_PRESETS.map((item) => {
                      const active = (form.facilities || []).includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleFacility(item)}
                          className={`text-xs px-3 py-1.5 rounded-lg font-medium border transition-all ${
                            active
                              ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-400'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}{item}
                        </button>
                      );
                    })}
                    {(form.facilities || [])
                      .filter((f) => !FACILITY_PRESETS.includes(f))
                      .map((custom) => (
                        <button
                          key={custom}
                          type="button"
                          onClick={() => toggleFacility(custom)}
                          className="text-xs px-3 py-1.5 rounded-lg font-medium border bg-emerald-600 border-emerald-600 text-white shadow-xs"
                        >
                          ✓ {custom} ✕
                        </button>
                      ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={facilityInput}
                      onChange={(e) => setFacilityInput(e.target.value)}
                      placeholder="Add custom service or facility (e.g. Rooftop Lounge, EV Charging)"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomFacility();
                        }
                      }}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addCustomFacility}
                      disabled={!facilityInput.trim()}
                      className="text-xs gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Service
                    </Button>
                  </div>
                </div>

                {/* Category-Specific Policies & Rules */}
                {(() => {
                  const policyProfile = getCategoryPolicyProfile(registeredCategory || user?.businessCategory);
                  const customPolicies = Array.isArray(form.policies) ? form.policies : [];
                  return (
                    <div className="pt-3 mt-3 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-700">
                          {policyProfile.title}
                        </p>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {policyProfile.key}
                        </span>
                      </div>

                      {policyProfile.showTimings && (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <FieldLabel>Check-In Time</FieldLabel>
                            <Input
                              value={form.checkInTime || ''}
                              onChange={(e) => setMeta('checkInTime', e.target.value)}
                              placeholder="14:00"
                            />
                          </div>
                          <div>
                            <FieldLabel>Check-Out Time</FieldLabel>
                            <Input
                              value={form.checkOutTime || ''}
                              onChange={(e) => setMeta('checkOutTime', e.target.value)}
                              placeholder="11:00"
                            />
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <FieldLabel>{policyProfile.cancellationLabel}</FieldLabel>
                          <Input
                            value={form.cancellationPolicy || ''}
                            onChange={(e) => setMeta('cancellationPolicy', e.target.value)}
                            placeholder={policyProfile.cancellationPlaceholder}
                          />
                        </div>
                        <div>
                          <FieldLabel>{policyProfile.secondaryLabel}</FieldLabel>
                          <Input
                            value={form.idRequirement || ''}
                            onChange={(e) => setMeta('idRequirement', e.target.value)}
                            placeholder={policyProfile.secondaryPlaceholder}
                          />
                        </div>
                      </div>

                      <div>
                        <FieldLabel hint="(one rule per line — shown under Policies in the app)">
                          {policyProfile.rulesLabel}
                        </FieldLabel>
                        <textarea
                          value={form.houseRules || ''}
                          onChange={(e) => setMeta('houseRules', e.target.value)}
                          placeholder={policyProfile.rulesPlaceholder}
                          rows={3}
                          className="w-full p-2.5 rounded-md border border-input bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      {/* Quick Category Policy Presets */}
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-slate-500">
                          Quick Add {policyProfile.key} Policies
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {policyProfile.presets.map((preset) => {
                            const exists = customPolicies.some(
                              (p) => p.title?.toLowerCase() === preset.title.toLowerCase()
                            );
                            return (
                              <button
                                key={preset.title}
                                type="button"
                                disabled={exists}
                                onClick={() => setMeta('policies', [...customPolicies, { ...preset }])}
                                className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 disabled:opacity-40 transition-colors"
                              >
                                + {preset.title}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Custom Policies List */}
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-700">
                            Additional Custom Policies ({customPolicies.length})
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setMeta('policies', [...customPolicies, { title: '', description: '' }])
                            }
                          >
                            + Add Policy
                          </Button>
                        </div>

                        {customPolicies.map((pol, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2"
                          >
                            <div className="flex items-center gap-2">
                              <Input
                                value={pol.title || ''}
                                onChange={(e) => {
                                  const next = [...customPolicies];
                                  next[idx] = { ...next[idx], title: e.target.value };
                                  setMeta('policies', next);
                                }}
                                placeholder="Policy title (e.g. Allergy Notice, Dress Code)"
                                className="bg-white h-8 text-xs font-semibold"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setMeta('policies', customPolicies.filter((_, i) => i !== idx))
                                }
                                className="px-2 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded"
                              >
                                Remove
                              </button>
                            </div>
                            <Input
                              value={pol.description || ''}
                              onChange={(e) => {
                                const next = [...customPolicies];
                                next[idx] = { ...next[idx], description: e.target.value };
                                setMeta('policies', next);
                              }}
                              placeholder="Policy details shown to customers..."
                              className="bg-white h-8 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

              </CardContent>
            </Card>
            </>
            )}

            {/* ── 7. FULL PREVIEW & LANE VIBE ── */}
            {activeSection === 'preview' && (
              <div className="contents">
                {showPreview && <div data-profile-preview className="min-w-0 lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-6">
                  <div className="mb-3 flex items-center gap-2">
                    <Eye className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-bold text-slate-700">HeyLane App Preview</span>
                  </div>
                  <StorefrontAppPreview data={form} category={registeredCategory} vibeData={vibeData} businessId={user?.businessId || activeBranchFromStore?.businessId || user?.business?.id} branchId={branchId} onClose={() => setShowPreview(false)} />
                </div>}

                <div className={`min-w-0 space-y-4 ${showPreview ? 'lg:col-span-8 lg:col-start-1 lg:row-start-2' : ''}`}>
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                    <p className="mb-2 text-sm font-semibold text-emerald-700">Your customer experience</p>
                    <h2 className="text-xl font-bold text-slate-900">See your business come to life</h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">The preview follows the customer app's place page and updates with your profile edits. Scroll inside the phone to review photos, details, policies and your location.</p>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {[['Cover photos', form.coverPhotos.length], ['Logo', form.logoUrl ? 'Added' : 'Not added'], ['Location', form.latitude && form.longitude ? 'Pin selected' : 'Select a pin'], ['Contact', form.phone ? 'Added' : 'Not added']].map(([label, value]) => <div key={label} className="rounded-xl bg-white p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value}</p></div>)}
                    </div>
                    <p className="mt-4 text-sm text-emerald-800">Preview includes unsaved edits. Save Changes to publish to the app. Customer points depend on the signed-in member.</p>
                  </div>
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
                        onClick={() => navigate(/SALON|SPA|BEAUTY|PARLOUR/i.test(registeredCategory) ? '/salon/lane-vibe' : /HOTEL|STAY|RESORT|LODGE/i.test(registeredCategory) ? '/hotel/lane-vibe' : '/lane-vibe')}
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
                          <p className="text-xs text-slate-400">No vibe tags selected yet.</p>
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
            <div data-profile-preview className="min-w-0 lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:row-span-2">
              <div className="sticky top-6 space-y-4">
                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <Eye className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-bold text-slate-700">App Preview</span>
                    <span className="text-xs text-slate-400">(live as you type)</span>
                  </div>
                  <StorefrontAppPreview data={form} category={registeredCategory} vibeData={vibeData} businessId={user?.businessId || activeBranchFromStore?.businessId || user?.business?.id} branchId={branchId} onClose={() => setShowPreview(false)} />
                </div>

              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
