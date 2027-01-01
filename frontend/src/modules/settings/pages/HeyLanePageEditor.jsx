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
import { useFormGuard } from '@/shared/hooks/useUnsavedWarning';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Camera, MapPin, Clock, Phone, MessageSquare,
  Plus, Trash2, Save, CheckCircle2, AlertCircle, Eye, EyeOff,
  Globe, Instagram, Facebook, Loader2, Upload, X, ChevronDown,
  Image, Star, ReceiptIndianRupee as Receipt, Building2, Sparkles, GripVertical, LogIn, Lock
} from 'lucide-react';
import PageHeader from '@/shared/components/ui/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { httpClient, safeErrorMessage, getImageUrl } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  brandFoodPanelText,
  getFoodPanelBrand,
  isFoodDiningCategory,
  isHotelStayCategory,
  isHybridFoodDiningCategory,
} from '@/shared/utils/businessPanel';
import { vibeApi, EMPTY_VIBE_DATA } from '@/modules/marketing/api/vibeApi';
import BusinessHoursEditor from '../components/BusinessHoursEditor';
import BusinessTaxSettings from '../components/BusinessTaxSettings';
import { hotelProfileSource } from '../utils/hotelProfileSource';
import BusinessLocationPicker from '../components/BusinessLocationPicker';
import StorefrontAppPreview from '../components/StorefrontAppPreview';
import { branchProfilePatch, profileValidationMessage } from '../utils/branchProfilePatch';
import { sanitizeBasicPhoneInput } from '@/shared/utils/validation';
import {
  FACILITY_ICON_OPTIONS,
  getFacilityIconComponent,
  inferFacilityIconKey,
  resolveFacilityIconKey,
} from '../utils/facilityIcons';

// ─── Constants ───────────────────────────────────────────────────────────────

const CAFE_PHOTO_LIMIT = 20;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SOCIAL_PLATFORM_OPTIONS = [
  'YouTube',
  'WhatsApp',
  'X (Twitter)',
  'LinkedIn',
  'Pinterest',
  'Snapchat',
  'Threads',
  'Other',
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
  hotelHeroCaptions: [],
  highlightPhotos: [],
  openingHours: defaultHours(),
  openingHoursTimeFormat: '12h',
  website: '',
  instagram: '',
  facebook: '',
  socialLinks: [],
  tags: [],
  featuredQuote: '',
  replyInChat: true,
  offerText: '',
  offerPrice: '',
  checkInTime: '14:00',
  checkOutTime: '11:00',
  houseRules: '',
  cancellationPolicy: '',
  idRequirement: '',
  policies: [],
  facilities: [],
  facilityIcons: {},
});

const getCategoryPolicyProfile = (rawCategory) => {
  const cat = String(rawCategory || '').toUpperCase();
  if (isHotelStayCategory(cat)) {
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
  if (isFoodDiningCategory(cat)) {
    return {
      key: 'CAFE',
      title: brandFoodPanelText('Café & Dining Policies', cat),
      showTimings: false,
      cancellationLabel: 'Order Cancellation & Takeaway Policy',
      cancellationPlaceholder: 'Orders cannot be cancelled once kitchen preparation starts',
      secondaryLabel: 'Table Reservation & Seating Policy',
      secondaryPlaceholder: 'Reserved tables are held for 15 mins; walk-ins welcome',
      rulesLabel: brandFoodPanelText('Café Rules & Dining Guidelines', cat),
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

const getCategoryFacilityProfile = (rawCategory) => {
  const cat = String(rawCategory || '').toUpperCase();
  if (/SALON|SPA|BEAUTY|PARLOUR|WELLNESS|BARBER/.test(cat)) {
    return {
      label: 'Salon Facilities',
      placeholder: 'Add custom salon facility (e.g. Keratin Lounge, Bridal Studio)',
      presets: [
        'AC Salon Lounge',
        'Free WiFi',
        'Parking Available',
        'Sanitized Tools',
        'Organic & Herbal Products',
        'Bridal Makeup Suite',
        'Private Hair Wash Station',
        'VIP Styling Room',
        'Walk-ins Welcome',
        'Digital & UPI Payment',
        'Card Payment',
        'Wheelchair Accessible',
      ],
    };
  }
  if (isFoodDiningCategory(cat)) {
    const isHybridDining = isHybridFoodDiningCategory(cat);
    return {
      label: brandFoodPanelText(isHybridDining ? 'Café & Dining Amenities' : 'Café Amenities', cat),
      placeholder: brandFoodPanelText(
        isHybridDining
          ? 'Add custom amenity (e.g. Rooftop Patio, Family Dining, Live Kitchen)'
          : 'Add custom café amenity (e.g. Rooftop Patio, Board Games)',
        cat,
      ),
      presets: [
        'Wi-Fi',
        'Work Friendly',
        'Good for Groups',
        'Veg Options',
        'Parking',
        'Accessible',
        ...(isHybridDining ? ['Full Dining Menu', 'Live Kitchen & Chef Specials', 'Valet Parking'] : []),
        'Outdoor Seating',
        'AC Dining Area',
        'Live Music & Vibe',
        'Takeaway Counter',
        'Pet Friendly Seating',
        'Power Outlets at Tables',
        'Digital & UPI Payment',
      ],
    };
  }
  if (isHotelStayCategory(cat)) {
    return {
      label: 'Hotel Facilities',
      placeholder: 'Add custom hotel facility (e.g. EV Charging, Rooftop Lounge)',
      presets: [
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
      ],
    };
  }
  if (/PHARMACY|MEDICAL|CLINIC|HOSPITAL|HEALTH|DOCTOR/.test(cat)) {
    return {
      label: 'Pharmacy & Clinic Facilities',
      placeholder: 'Add custom facility (e.g. 24/7 Counter, Nebulizer Room)',
      presets: [
        'Home Delivery',
        '24/7 Emergency Support',
        'Cold-Chain Storage',
        'Doctor Consultation Desk',
        'Generic Medicines Available',
        'Digital & UPI Payment',
        'Senior Citizen Priority',
        'Wheelchair Accessible',
      ],
    };
  }
  return {
    label: 'Store Facilities',
    placeholder: 'Add custom facility (e.g. Express Pickup, Home Delivery)',
    presets: [
      'Free Home Delivery',
      'Store Pickup',
      'Parking Available',
      'Fresh Daily Stock',
      'Bulk & Monthly Orders',
      'Digital & UPI Payment',
      'Card Payment',
      'Air-Conditioned Store',
    ],
  };
};

const resolveAdminImg = (url) => (url ? getImageUrl(url) : '');

// ─── Sub-components ───────────────────────────────────────────────────────────

/** "+91XXXXXXXXXX" or "91XXXXXXXXXX" shown as the 10 digits. */
const localMobile = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
};
const mobileError = (value) => (value && !/^[6-9]\d{9}$/.test(value) ? 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.' : '');
const pinError = (value) => (value && !/^[1-9]\d{5}$/.test(value) ? 'Enter a 6-digit PIN code.' : '');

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

function PhotoCard({ url, onRemove, index, highlighted, onToggleHighlight }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video flex items-center justify-center">
      {url ? (
        <>
          <img
            src={resolveAdminImg(url)}
            alt={`Business photo ${index + 1}`}
            draggable={false}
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
          {onToggleHighlight && (
            <button
              type="button"
              onClick={onToggleHighlight}
              aria-pressed={highlighted}
              className={`absolute bottom-2 right-2 z-10 rounded-full px-2.5 py-1 text-[10px] font-bold shadow ${highlighted ? 'bg-purple-600 text-white' : 'bg-white/95 text-slate-700'}`}
            >
              {highlighted ? '★ Highlighted' : '☆ Highlight'}
            </button>
          )}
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
  const formGuard = useFormGuard();
  const [branchId, setBranchId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null); // { type: 'success'|'error', message }
  const [facilityInput, setFacilityInput] = useState('');
  const [facilityIconInput, setFacilityIconInput] = useState('auto');
  const [registeredCategory, setRegisteredCategory] = useState('BUSINESS');
  const [pendingHeroDelete, setPendingHeroDelete] = useState(null);
  const [registeredName, setRegisteredName] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [searchParams] = useSearchParams();
  const [showPreview, setShowPreview] = useState(true);
  const [activeSection, setActiveSection] = useState(() => ['tax', 'photos', 'hours', 'contact', 'details'].includes(searchParams.get('section')) ? searchParams.get('section') : 'identity');
  const hasPreview = showPreview;
  const taxSettingsRef = useRef(null);
  const previewContainerRef = useRef(null);
  const [previewStickyTop, setPreviewStickyTop] = useState(140);
  useEffect(() => {
    const section = searchParams.get('section');
    if (['tax', 'photos', 'hours', 'contact', 'details', 'identity'].includes(section)) setActiveSection(section);
  }, [searchParams]);
  useEffect(() => {
    if (loading || !showPreview) return undefined;
    const updateStickyTop = () => {
      const el = previewContainerRef.current;
      const previewHeight = el ? el.getBoundingClientRect().height : 0;
      const viewportHeight = window.innerHeight || 900;
      const topNav = document.querySelector('header.sticky');
      const topNavH = topNav ? topNav.getBoundingClientRect().height : 0;
      const pageHdr = document.querySelector('.cafe-discovery-page [data-owner-page-header]');
      const pageHdrH = pageHdr ? pageHdr.getBoundingClientRect().height : 74;
      const desiredTop = Math.round(topNavH + pageHdrH + 16);
      // Scroll right column only until the bottom of App Preview fits in view, then freeze position.
      const nextTop = previewHeight > 0
        ? Math.min(desiredTop, viewportHeight - previewHeight - 20)
        : desiredTop;
      setPreviewStickyTop(Math.round(nextTop));
    };
    updateStickyTop();
    const rafId = window.requestAnimationFrame(updateStickyTop);
    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateStickyTop);
      if (previewContainerRef.current) observer.observe(previewContainerRef.current);
      const topNav = document.querySelector('header.sticky');
      if (topNav) observer.observe(topNav);
      const pageHdr = document.querySelector('.cafe-discovery-page [data-owner-page-header]');
      if (pageHdr) observer.observe(pageHdr);
    }
    window.addEventListener('resize', updateStickyTop);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('resize', updateStickyTop);
    };
  }, [loading, showPreview, activeSection, registeredCategory]);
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
    const onHighlightsChanged = (e) => {
      if (Array.isArray(e?.detail?.highlightPhotos)) {
        setForm((f) => ({ ...f, highlightPhotos: e.detail.highlightPhotos, ...(isFoodDiningCategory(registeredCategory) ? { coverPhotos: [...new Set([...f.coverPhotos, ...e.detail.highlightPhotos])] } : {}) }));
      }
    };
    window.addEventListener('branch_highlights_changed', onHighlightsChanged);
    return () => {
      window.removeEventListener('auth:session-expired', onExpired);
      window.removeEventListener('branch_highlights_changed', onHighlightsChanged);
    };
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

        if (primary && isHotelStayCategory(primary.business?.category || user?.business?.category || user?.businessCategory || '')) {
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
          const nextCat =
            primary.business?.category ||
            user?.business?.category ||
            user?.businessCategory ||
            'BUSINESS';
          setRegisteredCategory(nextCat);
          const meta = primary.metadata || {};
          const isGenericBranchName =
            !primary.name ||
            ['main branch', 'primary branch', 'default branch'].includes(primary.name.trim().toLowerCase());
          const resolvedCafeName =
            meta.storefrontName ||
            (!isGenericBranchName ? primary.name : null) ||
            user?.business?.name ||
            getFoodPanelBrand(nextCat).defaultBusinessName;
          const loadedForm = {
            name: resolvedCafeName,
            phone: localMobile(primary.phone || user?.phone),
            addressLine1: primary.addressLine1 || '',
            addressLine2: primary.addressLine2 || '',
            city: primary.city || '',
            state: primary.state || '',
            postalCode: primary.postalCode === '000000' ? '' : primary.postalCode || '',
            latitude: primary.latitude?.toString() || '',
            longitude: primary.longitude?.toString() || '',
            tagline: meta.tagline || '',
            description: meta.description || '',
            logoUrl: meta.logoUrl || '',
            hotelStarRating: meta.hotelStarRating ?? '',
            hotelContactEmail: meta.hotelContactEmail || '',
            coverPhotos: Array.isArray(meta.coverPhotos) ? meta.coverPhotos.filter(Boolean) : [],
            hotelHeroCaptions: Array.isArray(meta.hotelHeroCaptions) ? meta.hotelHeroCaptions : [],
            highlightPhotos: Array.isArray(meta.highlightPhotos) ? meta.highlightPhotos : [],
            openingHours: meta.openingHours || defaultHours(),
            openingHoursTimeFormat: (meta.openingHoursTimeFormat === '24h' || meta.timeFormat === '24h') ? '24h' : '12h',
            website: meta.website || '',
            instagram: meta.instagram || '',
            facebook: meta.facebook || '',
            socialLinks: Array.isArray(meta.socialLinks) ? meta.socialLinks : [],
            tags: Array.isArray(meta.tags) ? meta.tags : [],
            featuredQuote: meta.featuredQuote || '',
            replyInChat: meta.replyInChat !== undefined ? meta.replyInChat : true,
            offerText: meta.offerText || '',
            offerPrice: meta.offerPrice || '',
            checkInTime: meta.checkInTime || '',
            checkOutTime: meta.checkOutTime || '',
            houseRules: meta.houseRules || '',
            cancellationPolicy: meta.cancellationPolicy || '',
            idRequirement: meta.idRequirement || '',
            policies: Array.isArray(meta.policies) ? meta.policies : [],
            facilities: Array.isArray(meta.facilities) ? meta.facilities : [],
            facilityIcons: (meta.facilityIcons && typeof meta.facilityIcons === 'object' && !Array.isArray(meta.facilityIcons))
              ? meta.facilityIcons
              : {},
          };
          if (isFoodDiningCategory(nextCat)) loadedForm.coverPhotos = [...new Set([...loadedForm.coverPhotos, ...loadedForm.highlightPhotos])];
          initialFormRef.current = loadedForm;
          setForm(loadedForm);
        } else {
          setRegisteredCategory(user?.business?.category || user?.businessCategory || 'BUSINESS');
          setRegisteredName(user?.business?.name || '');
          setForm((f) => ({
            ...f,
            name: user?.business?.name || '',
            phone: localMobile(user?.phone),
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



  const cafeGallery = isFoodDiningCategory(registeredCategory);
  const photoLimit = cafeGallery ? CAFE_PHOTO_LIMIT : 10;
  // Cafe highlights are a subset of the gallery, so a photo marked twice counts once.
  const photoCount = cafeGallery ? new Set([...form.coverPhotos, ...(form.highlightPhotos || [])]).size : form.coverPhotos.length;

  const toggleHighlight = (url) => setForm(f => {
    formGuard.mark();
    const current = f.highlightPhotos || [];
    const next = current.includes(url) ? current.filter(item => item !== url) : [...current, url];
    return { ...f, highlightPhotos: f.coverPhotos.filter(item => next.includes(item)) };
  });

  const [draggedPhoto, setDraggedPhoto] = useState(null);
  // Highlights follow the order of the photos, so reordering here reorders them in the app too.
  const movePhoto = (from, to) => setForm(f => {
    formGuard.mark();
    if (from === to || from < 0 || to < 0 || from >= f.coverPhotos.length || to >= f.coverPhotos.length) return f;
    const coverPhotos = [...f.coverPhotos];
    coverPhotos.splice(to, 0, ...coverPhotos.splice(from, 1));
    return { ...f, coverPhotos, ...(cafeGallery ? { highlightPhotos: coverPhotos.filter(url => (f.highlightPhotos || []).includes(url)) } : {}) };
  });

  const removePhoto = (idx) => {
    formGuard.mark();
    setForm(f => ({
      ...f,
      coverPhotos: f.coverPhotos.filter((_, i) => i !== idx),
      ...(cafeGallery ? { highlightPhotos: (f.highlightPhotos || []).filter(url => url !== f.coverPhotos[idx]) } : {}),
    }));
    setPendingHeroDelete(null);
  };

  const editHeroCaption = (url, field, value) => {
    setForm(current => {
      const existing = current.hotelHeroCaptions.find(caption => caption.url === url);
      const next = { ...existing, url, [field]: value };
      return { ...current, hotelHeroCaptions: [...current.hotelHeroCaptions.filter(caption => caption.url !== url), next] };
    });
  };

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
    const room = Math.max(0, photoLimit - photoCount);
    setUploadingMedia(true);
    try {
      for (const file of files.slice(0, room)) {
        const optimizedUrl = await compressImage(file);
        if (optimizedUrl) {
          const serverUrl = await uploadMediaDataUrl(optimizedUrl);
          setForm((f) => ({ ...f, coverPhotos: [...f.coverPhotos, serverUrl] }));
        }
      }
      if (files.length > room) showToast('error', `You can keep up to ${photoLimit} photos. ${files.length - room} not added.`);
      else showToast('success', 'Photo uploaded! Click Save Changes to publish.');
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
      const exists = current.includes(item);
      const nextFacilities = exists ? current.filter((x) => x !== item) : [...current, item];
      const nextIcons = { ...(f.facilityIcons || {}) };
      if (!exists && !nextIcons[item]) {
        nextIcons[item] = inferFacilityIconKey(item);
      }
      return {
        ...f,
        facilities: nextFacilities,
        facilityIcons: nextIcons,
      };
    });

  const setFacilityIcon = (item, iconKey) =>
    setForm((f) => ({
      ...f,
      facilityIcons: { ...(f.facilityIcons || {}), [item]: iconKey },
    }));

  const addCustomFacility = () => {
    const trimmed = facilityInput.trim();
    if (!trimmed) return;
    const chosenIcon = facilityIconInput === 'auto'
      ? inferFacilityIconKey(trimmed)
      : facilityIconInput;
    setForm((f) => {
      const current = Array.isArray(f.facilities) ? f.facilities : [];
      const nextIcons = { ...(f.facilityIcons || {}), [trimmed]: chosenIcon };
      if (current.includes(trimmed)) {
        return { ...f, facilityIcons: nextIcons };
      }
      return { ...f, facilities: [...current, trimmed], facilityIcons: nextIcons };
    });
    setFacilityInput('');
    setFacilityIconInput('auto');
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
    const contactError = mobileError(form.phone?.trim()) || pinError(form.postalCode?.trim());
    if (contactError) { showToast('error', contactError); setActiveSection('identity'); return; }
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
      const resolvedHeroCaptions = [];
      for (const p of form.coverPhotos || []) {
        if (typeof p !== 'string' || !p.trim()) continue;
        const url = p.startsWith('data:') ? await uploadMediaDataUrl(p) : p.trim();
        resolvedCovers.push(url);
        const caption = form.hotelHeroCaptions.find(item => item.url === p);
        const title = String(caption?.title || '').trim();
        const subtitle = String(caption?.subtitle || '').trim();
        if (title || subtitle) resolvedHeroCaptions.push({ url, title, subtitle });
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
      const cleanCafeName = form.name.trim() || user?.business?.name || getFoodPanelBrand(registeredCategory).defaultBusinessName;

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
          ...(isHotelStayCategory(registeredCategory) ? { hotelStarRating: form.hotelStarRating, hotelContactEmail: form.hotelContactEmail } : {}),
          coverPhotos: resolvedCovers,
          ...(isHotelStayCategory(registeredCategory) ? { hotelHeroCaptions: resolvedHeroCaptions } : {}),
          highlightPhotos: resolvedHighlights,
          facilities: Array.isArray(form.facilities) ? form.facilities : [],
          facilityIcons: Object.fromEntries(
            (Array.isArray(form.facilities) ? form.facilities : []).map((name) => [
              name,
              resolveFacilityIconKey(name, form.facilityIcons),
            ]),
          ),
          openingHours: form.openingHours,
          openingHoursTimeFormat: form.openingHoursTimeFormat === '24h' ? '24h' : '12h',
          website: form.website,
          instagram: form.instagram,
          facebook: form.facebook,
          socialLinks: (Array.isArray(form.socialLinks) ? form.socialLinks : [])
            .map((item) => ({
              platform: String(item?.platform || '').trim(),
              url: String(item?.url || '').trim(),
            }))
            .filter((item) => item.platform || item.url),
          tags: form.tags,
          featuredQuote: form.featuredQuote,
          replyInChat: form.replyInChat,
          offerText: form.offerText,
          offerPrice: form.offerPrice,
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
        hotelHeroCaptions: resolvedHeroCaptions,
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
      try {
        await useMockSessionStore.getState().loadBranches(true);
      } catch (_) {}
      window.dispatchEvent(
        new CustomEvent('heylane_business_updated', {
          detail: {
            name: cleanCafeName,
            businessId: user?.businessId || user?.business?.id || null,
            logoUrl: form.logoUrl || resolvedCovers[0] || '',
          },
        }),
      );
      formGuard.saved();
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
    <div className="cafe-discovery-page min-h-screen bg-slate-50/60 pb-24" onChange={formGuard.onChange}>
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
            { id: 'identity', label: 'Business Identity & Location', icon: Building2 },
            { id: 'photos', label: 'Photos', icon: Camera },
            { id: 'hours', label: 'Hours', icon: Clock },
            { id: 'contact', label: 'Contact', icon: MessageSquare },
            { id: 'tax', label: 'Tax & GST', icon: Receipt },
            { id: 'details', label: 'Facilities & Policies', icon: Building2 },
          ].map(({ id, label, icon: TabIcon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSection(id)}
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
          <div className={`min-w-0 space-y-6 ${showPreview ? 'lg:col-span-8 lg:col-start-1 lg:row-start-2' : ''}`}>
            {activeSection === 'tax' && <BusinessTaxSettings ref={taxSettingsRef} category={registeredCategory} onSavingChange={setSaving} onMessage={showToast} />}

            {/* ── 1. BUSINESS IDENTITY & LOCATION (MERGED) ── */}
            {activeSection === 'identity' && (
            <Card className="rounded-2xl border-slate-200 shadow-xs">
              <CardHeader className="pb-3">
                <SectionLabel icon={Building2} color="orange">Business Identity &amp; Location</SectionLabel>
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
                {isHotelStayCategory(registeredCategory) && <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div><FieldLabel>Hotel star category</FieldLabel><select aria-label="Hotel star category" value={form.hotelStarRating} onChange={(event) => setMeta('hotelStarRating', event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Not specified</option>{[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} star{rating === 1 ? '' : 's'}</option>)}</select></div>
                  <div><FieldLabel>Hotel contact email</FieldLabel><Input type="email" aria-label="Hotel contact email" value={form.hotelContactEmail} onChange={(event) => setMeta('hotelContactEmail', event.target.value)} placeholder="Enter hotel contact email (e.g. reservations@hotel.com)" /></div>
                </div>}
                <div>
                  <FieldLabel hint="(shown under the business name in app)">Tagline</FieldLabel>
                  <Input
                    value={form.tagline}
                    onChange={(e) => setMeta('tagline', e.target.value)}
                    placeholder="Enter a short tagline for your business"
                    maxLength={100}
                  />
                </div>
                <div>
                  <FieldLabel hint="(shown at the bottom of your business profile · 150–200 words)">About Your Business</FieldLabel>
                  <textarea
                    value={form.description}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const words = raw.trim() ? raw.trim().split(/\s+/) : [];
                      if (words.length <= 200) {
                        setMeta('description', raw);
                      } else {
                        setMeta('description', words.slice(0, 200).join(' '));
                      }
                    }}
                    placeholder="Write 150–200 words explaining what makes your business special..."
                    rows={5}
                    className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm resize-y focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                  {(() => {
                    const count = form.description?.trim() ? form.description.trim().split(/\s+/).length : 0;
                    const colorClass = count > 0 && count < 150 ? 'text-amber-600' : count >= 150 ? 'text-emerald-700' : 'text-slate-500';
                    return (
                      <div className={`mt-1 flex items-center justify-between text-xs font-medium ${colorClass}`}>
                        <span>Recommended: 150–200 words</span>
                        <span>{count} / 200 words</span>
                      </div>
                    );
                  })()}
                </div>
                <div>
                  <FieldLabel>Business Logo</FieldLabel>
                  <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5">
                    {form.logoUrl ? <img src={resolveAdminImg(form.logoUrl)} alt="Business logo" className="h-16 w-16 rounded-xl border border-slate-200 bg-white object-contain" /> : <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white text-slate-400 border border-slate-200"><Image className="h-6 w-6" /></div>}
                    <div className="space-y-1.5">
                      <input ref={logoFileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="Upload business logo" onChange={handleLogoPick} />
                      <div className="flex flex-wrap items-center gap-2">
                        <Button type="button" size="sm" variant="outline" disabled={uploadingLogo || saving} onClick={() => logoFileInputRef.current?.click()} className="h-8 px-3 text-xs font-bold rounded-lg">
                          {uploadingLogo ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-1.5 h-3.5 w-3.5" />}{uploadingLogo ? 'Uploading…' : form.logoUrl ? 'Change Logo' : 'Upload Logo'}
                        </Button>
                        {form.logoUrl && <button type="button" disabled={uploadingLogo || saving} onClick={() => setMeta('logoUrl', '')} className="text-xs font-semibold text-rose-600 hover:underline">Remove</button>}
                      </div>
                      <p className="text-[11px] text-slate-500">PNG, JPG or WebP, up to 5 MB.</p>
                    </div>
                  </div>
                </div>

                {/* Merged Location Section */}
                <div className="pt-4 border-t border-slate-100 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <MapPin className="w-4 h-4 text-blue-500" />
                    <span>Location &amp; Address</span>
                  </div>
                  <div>
                    <FieldLabel>Address Line 1</FieldLabel>
                    <Input
                      value={form.addressLine1}
                      onChange={(e) => set('addressLine1', e.target.value)}
                      placeholder="Enter your street address (Address Line 1)"
                    />
                  </div>
                  <div>
                    <FieldLabel hint="(optional)">Address Line 2</FieldLabel>
                    <Input
                      value={form.addressLine2}
                      onChange={(e) => set('addressLine2', e.target.value)}
                      placeholder="Enter floor, building, or landmark (Address Line 2)"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <FieldLabel>City</FieldLabel>
                      <Input value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="Enter your city" />
                    </div>
                    <div>
                      <FieldLabel>State</FieldLabel>
                      <Input value={form.state} onChange={(e) => set('state', e.target.value)} placeholder="Enter your state" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <FieldLabel>Postal / PIN Code</FieldLabel>
                      <Input
                        value={form.postalCode}
                        maxLength={6}
                        inputMode="numeric"
                        aria-invalid={Boolean(pinError(form.postalCode))}
                        onChange={(e) => set('postalCode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="6-digit PIN code"
                      />
                      {pinError(form.postalCode) && <p role="alert" className="mt-1 text-xs font-semibold text-rose-600">{pinError(form.postalCode)}</p>}
                    </div>
                    <div>
                      <FieldLabel>Business Phone Number</FieldLabel>
                      <Input
                        type="tel"
                        inputMode="numeric"
                        value={form.phone}
                        aria-invalid={Boolean(mobileError(form.phone))}
                        onChange={(e) => set('phone', sanitizeBasicPhoneInput(e.target.value, 10))}
                        placeholder="10-digit mobile number"
                      />
                      {mobileError(form.phone) && <p role="alert" className="mt-1 text-xs font-semibold text-rose-600">{mobileError(form.phone)}</p>}
                    </div>
                  </div>

                  <BusinessLocationPicker latitude={form.latitude} longitude={form.longitude} address={[form.addressLine1, form.city, form.state].filter(Boolean).join(', ')} onChange={updateLocation} />
                  {isFoodDiningCategory(registeredCategory) && <Link to="/restaurant/lane-map" className="inline-block text-xs font-semibold underline">Or place the pin on a satellite map</Link>}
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
                  {cafeGallery ? `Upload up to ${photoLimit} photos, then tap ☆ Highlight on the ones to feature in your profile highlights.` : 'Upload cover photos and highlight photos directly from your device below.'}
                </p>

                <section aria-label="Cover photos" className="space-y-3">
                  <FieldLabel hint={`(up to ${photoLimit} photos)`}>{isHotelStayCategory(registeredCategory) ? 'Hotel Hero Photos' : cafeGallery ? 'Your Photos' : 'Cover Photos'} ({photoCount}/{photoLimit})</FieldLabel>
                  <p className="text-xs text-slate-500">The first photo is the cover shown in the app. Drag a photo, or use its arrows, to reorder.</p>
                {/* Photo grid with sequence controls */}
                {form.coverPhotos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {form.coverPhotos.map((url, idx) => (
                      <div
                        key={url}
                        draggable
                        onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(idx)); setDraggedPhoto(idx); }}
                        onDragOver={(e) => { if (draggedPhoto !== null) e.preventDefault(); }}
                        onDrop={(e) => { e.preventDefault(); if (draggedPhoto !== null) movePhoto(draggedPhoto, idx); setDraggedPhoto(null); }}
                        onDragEnd={() => setDraggedPhoto(null)}
                        className={`space-y-1 cursor-grab ${draggedPhoto === idx ? 'opacity-40' : ''}`}
                      >
                        <PhotoCard url={url} index={idx} onRemove={() => isHotelStayCategory(registeredCategory) ? setPendingHeroDelete(url) : removePhoto(idx)} highlighted={(form.highlightPhotos || []).includes(url)} onToggleHighlight={cafeGallery ? () => toggleHighlight(url) : undefined} />
                        {isHotelStayCategory(registeredCategory) && (
                          <div className="space-y-2 rounded-lg border border-[#3D1C00] bg-[#1A1A1A] p-2 text-xs text-white">
                            <label className="grid gap-1">Title<Input value={form.hotelHeroCaptions.find(item => item.url === url)?.title || ''} maxLength={120} onChange={event => editHeroCaption(url, 'title', event.target.value)} className="border-[#3D1C00] bg-[#0D0D0D] text-white" /></label>
                            <label className="grid gap-1">Subtitle<Input value={form.hotelHeroCaptions.find(item => item.url === url)?.subtitle || ''} maxLength={240} onChange={event => editHeroCaption(url, 'subtitle', event.target.value)} className="border-[#3D1C00] bg-[#0D0D0D] text-white" /></label>
                            {pendingHeroDelete === url && <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setPendingHeroDelete(null)}>Keep photo</button><button type="button" onClick={() => removePhoto(idx)} className="font-semibold text-[#F59820]">Remove photo</button></div>}
                          </div>
                        )}
                        <div className="flex items-center justify-between px-1 text-[11px] text-slate-500">
                          <span className="font-semibold">Slide #{idx + 1}</span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => movePhoto(idx, idx - 1)}
                              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-bold"
                              title="Move earlier"
                            >
                              ←
                            </button>
                            <button
                              type="button"
                              disabled={idx === form.coverPhotos.length - 1}
                              onClick={() => movePhoto(idx, idx + 1)}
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

                {/* Compact Upload Photo trigger */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    aria-label="Upload cover photos"
                    ref={fileInputRef}
                    onChange={handleFilePick}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={photoCount >= photoLimit || uploadingMedia}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingMedia ? 'Uploading…' : 'Upload Photo'}</span>
                  </button>
                  <span className="text-[11px] text-slate-400">
                    {photoCount >= photoLimit ? `Maximum ${photoLimit} photos reached.` : `Add up to ${photoLimit} PNG/JPG photos`}
                  </span>
                </div>
                </section>

                {/* Highlight Images Section */}
                {!cafeGallery && <section aria-label="Highlight photos" className="pt-4 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <FieldLabel hint="(featured gallery images shown in your profile highlights)">
                      Highlight Photos ({(form.highlightPhotos || []).length})
                    </FieldLabel>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      aria-label="Upload highlight photos"
                      ref={highlightFileInputRef}
                      onChange={handleHighlightFilePick}
                    />
                    <button
                      type="button"
                      onClick={() => highlightFileInputRef.current?.click()}
                      disabled={uploadingMedia}
                      className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingMedia ? 'Uploading…' : 'Upload Highlight'}</span>
                    </button>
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
                </section>}

              </CardContent>
            </Card>
            )}

            {/* ── 3. LOCATION ── */}
            {/* ── 4. OPENING HOURS ── */}
            {activeSection === 'hours' && (
              <BusinessHoursEditor
                hours={form.openingHours}
                timeFormat={form.openingHoursTimeFormat}
                onChange={(hours) => setMeta('openingHours', hours)}
                onTimeFormatChange={(nextFormat) => setMeta('openingHoursTimeFormat', nextFormat)}
              />
            )}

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

                {/* Additional Dynamic Social Media Links */}
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-700">Additional Social Media Links</p>
                      <p className="text-[11px] text-slate-400">Add YouTube, WhatsApp Channel, X, LinkedIn, or any custom social link.</p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setMeta('socialLinks', [
                          ...(Array.isArray(form.socialLinks) ? form.socialLinks : []),
                          { platform: 'YouTube', url: '' },
                        ])
                      }
                      className="h-8 px-3 text-xs font-bold gap-1 shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Social Media
                    </Button>
                  </div>

                  {(Array.isArray(form.socialLinks) ? form.socialLinks : []).map((item, sIdx) => (
                    <div key={sIdx} className="grid grid-cols-1 sm:grid-cols-[11rem_1fr_auto] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
                      <select
                        aria-label={`Social media platform ${sIdx + 1}`}
                        value={SOCIAL_PLATFORM_OPTIONS.includes(item.platform) ? item.platform : 'Other'}
                        onChange={(e) => {
                          const next = [...(form.socialLinks || [])];
                          next[sIdx] = { ...next[sIdx], platform: e.target.value };
                          setMeta('socialLinks', next);
                        }}
                        className="h-9 rounded-md border border-input bg-white px-2.5 text-xs font-semibold text-slate-800"
                      >
                        {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                      <Input
                        value={item.url || ''}
                        onChange={(e) => {
                          const next = [...(form.socialLinks || [])];
                          next[sIdx] = { ...next[sIdx], url: e.target.value };
                          setMeta('socialLinks', next);
                        }}
                        placeholder={`Enter your ${item.platform || 'social media'} URL or handle`}
                        className="h-9 bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setMeta(
                            'socialLinks',
                            (form.socialLinks || []).filter((_, i) => i !== sIdx),
                          )
                        }
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors justify-self-end"
                        title="Remove social media link"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            )}

            {activeSection === 'details' && (
            <>
            <Card className="rounded-2xl border-slate-200 shadow-xs">
              <CardHeader className="pb-3"><SectionLabel icon={Building2} color="emerald">Facilities & Policies</SectionLabel></CardHeader>
              <CardContent className="space-y-5">
                {/* Services & Facilities Provided (Category-specific) */}
                {(() => {
                  const facilityProfile = getCategoryFacilityProfile(registeredCategory || user?.businessCategory);
                  return (
                    <div className="pt-3 mt-3 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-700">
                          Services &amp; Facilities Provided
                          <span className="ml-1.5 font-normal text-slate-400">(shown as boxes on your app profile)</span>
                        </p>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {facilityProfile.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {facilityProfile.presets.map((item) => {
                          const active = (form.facilities || []).includes(item);
                          const iconKey = resolveFacilityIconKey(item, form.facilityIcons);
                          const FacilityIcon = getFacilityIconComponent(iconKey);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => toggleFacility(item)}
                              className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium border transition-all ${
                                active
                                  ? 'bg-emerald-700 border-emerald-700 text-white shadow-xs'
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-400'
                              }`}
                            >
                              <FacilityIcon className="w-3.5 h-3.5 shrink-0" />
                              <span>{item}</span>
                              <span className="text-[10px] opacity-80">{active ? '✓' : '+'}</span>
                            </button>
                          );
                        })}
                        {(form.facilities || [])
                          .filter((f) => !facilityProfile.presets.includes(f))
                          .map((custom) => {
                            const iconKey = resolveFacilityIconKey(custom, form.facilityIcons);
                            const CustomIcon = getFacilityIconComponent(iconKey);
                            return (
                              <button
                                key={custom}
                                type="button"
                                onClick={() => toggleFacility(custom)}
                                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium border bg-emerald-700 border-emerald-700 text-white shadow-xs"
                              >
                                <CustomIcon className="w-3.5 h-3.5 shrink-0" />
                                <span>{custom}</span>
                                <span className="text-[10px] opacity-80">✕</span>
                              </button>
                            );
                          })}
                      </div>
                      {(form.facilities || []).length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Selected Facility Icons (shown on your mobile app page)
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {(form.facilities || []).map((item) => {
                              const iconKey = resolveFacilityIconKey(item, form.facilityIcons);
                              const SelectedIcon = getFacilityIconComponent(iconKey);
                              return (
                                <div
                                  key={`icon-pick-${item}`}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                                >
                                  <SelectedIcon className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                  <span className="font-semibold text-slate-700">{item}</span>
                                  <select
                                    aria-label={`Icon for ${item}`}
                                    value={iconKey}
                                    onChange={(e) => setFacilityIcon(item, e.target.value)}
                                    className="ml-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 outline-none"
                                  >
                                    {FACILITY_ICON_OPTIONS.map((opt) => (
                                      <option key={opt.key} value={opt.key}>{opt.label}</option>
                                    ))}
                                  </select>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      <div className="flex flex-wrap sm:flex-nowrap gap-2">
                        <select
                          aria-label="Custom facility icon"
                          value={facilityIconInput}
                          onChange={(e) => setFacilityIconInput(e.target.value)}
                          className="h-9 rounded-md border border-input bg-white px-2.5 text-xs font-semibold text-slate-700"
                        >
                          <option value="auto">Auto Icon</option>
                          {FACILITY_ICON_OPTIONS.map((opt) => (
                            <option key={opt.key} value={opt.key}>{opt.label}</option>
                          ))}
                        </select>
                        <Input
                          value={facilityInput}
                          onChange={(e) => setFacilityInput(e.target.value)}
                          placeholder={facilityProfile.placeholder}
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
                  );
                })()}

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

          </div>{/* end left col */}

          {/* ── RIGHT: height-aware sticky live preview ── */}
          {showPreview && (
            <div
              ref={previewContainerRef}
              data-profile-preview
              style={{ top: `${previewStickyTop}px` }}
              className="min-w-0 lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:row-span-2 lg:sticky self-start lg:z-10"
            >
              <div className="space-y-4">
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
