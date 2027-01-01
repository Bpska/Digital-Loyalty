import { countSuffix } from '@/shared/utils/countDisplay';
import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import httpClient from '@/core/api/httpClient';
import {
  Sparkles,
  Star,
  MessageSquare,
  Search,
  Send,
  Plus,
  CheckCircle2,
  AlertCircle,
  QrCode,
  Copy,
  TrendingUp,
  ShieldCheck,
  RefreshCw,
  X,
  Award,
  Download,
  Scissors,
  Coffee,
  ShoppingBag,
  Hotel,
} from 'lucide-react';
import { vibeApi, EMPTY_VIBE_DATA } from '../api/vibeApi';
import {
  brandFoodPanelText,
  getFoodPanelBrand,
  isHotelStayCategory,
  isHybridFoodDiningCategory,
} from '@/shared/utils/businessPanel';
import LaneVibeIcon from '@/shared/components/icons/LaneVibeIcon';

const VERTICAL_CONFIG = {
  SALON: {
    badgeIcon: Scissors,
    badgeLabel: 'Lane Vibe™ • Salon Reputation & Ambience Pulse',
    subtitle:
      'Track live client ratings, salon ambience dimensions, verified styling reviews, and respond directly as owner.',
    personNoun: 'Client',
    personPlural: 'Clients',
    qrBtnLabel: 'Salon Vibe QR',
    addBtnLabel: 'Log Client Review',
    verifiedBadge: 'Verified Client',
    visitLabel: 'Service & Stylist Info',
    visitPlaceholder: 'e.g. Keratin Hair Spa & Cut • Walk-in Client',
    defaultVisit: 'Salon Grooming & Styling • Verified Visit',
    commentPlaceholder: 'What did the client love about the styling, hygiene, staff & salon ambience?',
    syncChannels: 'HeyLane Map • Salon Profile • Google',
    qrDescription:
      'Place this QR standee at your salon reception desk and styling mirrors to collect instant 5-star client vibe ratings.',
    presetTags: [
      '✨ Relaxing Salon Vibe',
      '💇 Expert Stylists',
      '🧼 Spotless Hygiene',
      '💎 Great Value',
      '🌿 Premium Products',
    ],
    dimensions: [
      { key: 'ambience', label: '🌟 Salon Ambience & Comfort' },
      { key: 'service', label: '💇 Stylist Skill & Hospitality' },
      { key: 'cleanliness', label: '🧼 Hygiene & Sterilization' },
      { key: 'value', label: '💎 Pricing & Value for Money' },
      { key: 'musicNoise', label: '🎵 Music & Relaxing Vibe' },
    ],
  },
  KIRANA: {
    badgeIcon: ShoppingBag,
    badgeLabel: 'Lane Vibe™ • Store Reputation & Shopper Pulse',
    subtitle:
      'Monitor neighbourhood shopper ratings, product freshness scores, verified feedback, and reply directly as store owner.',
    personNoun: 'Customer',
    personPlural: 'Customers',
    qrBtnLabel: 'Store Vibe QR',
    addBtnLabel: 'Log Customer Review',
    verifiedBadge: 'Verified Buyer',
    visitLabel: 'Order / Counter Visit Info',
    visitPlaceholder: 'e.g. Monthly Grocery Basket • Counter Bill',
    defaultVisit: 'Grocery Counter Purchase • Verified Buyer',
    commentPlaceholder: 'What did the shopper say about product quality, pricing, speed & store cleanliness?',
    syncChannels: 'HeyLane Map • Storefront • Google',
    qrDescription:
      'Print this QR standee for your billing counter so regular shoppers can rate your kirana store in seconds.',
    presetTags: [
      '🌾 Fresh Stock',
      '⚡ Fast Billing',
      '🧼 Clean Aisles',
      '💎 Honest MRP Deals',
      '🤝 Friendly Counter',
    ],
    dimensions: [
      { key: 'ambience', label: '🏪 Store Layout & Lighting' },
      { key: 'service', label: '🤝 Counter Speed & Politeness' },
      { key: 'cleanliness', label: '🧼 Shelf Hygiene & Freshness' },
      { key: 'value', label: '💎 Fair Prices & Discounts' },
      { key: 'musicNoise', label: '✨ Overall Shopping Ease' },
    ],
  },
  HOTEL: {
    badgeIcon: Hotel,
    badgeLabel: 'Lane Vibe™ • Guest Reputation & Stay Intelligence',
    subtitle:
      'Real-time guest sentiment, room & property vibe dimensions, verified stay reviews, and multi-channel reputation analytics.',
    personNoun: 'Guest',
    personPlural: 'Guests',
    qrBtnLabel: 'Guest Vibe QR',
    addBtnLabel: 'Log Guest Review',
    verifiedBadge: 'Verified Stay',
    visitLabel: 'Room & Stay Info',
    visitPlaceholder: 'e.g. Executive Deluxe #204 • 2 Nights',
    defaultVisit: 'Deluxe Room • Direct Booking',
    commentPlaceholder: 'What did the guest share about room comfort, front desk hospitality & cleanliness?',
    syncChannels: 'HeyLane Map • Google • OTA Channels',
    qrDescription:
      'Place this QR standee at your front-desk reception and guest rooms to collect verified 5-star stay reviews.',
    presetTags: [
      '🛏️ Cozy Rooms',
      '🛎️ Warm Front Desk',
      '🧼 Spotless Linen',
      '💎 Great Tariff Value',
      '🌙 Peaceful Sleep',
    ],
    dimensions: [
      { key: 'ambience', label: '🌟 Property Ambience & Decor' },
      { key: 'service', label: '🛎️ Front Desk & Hospitality' },
      { key: 'cleanliness', label: '🧼 Room & Linen Cleanliness' },
      { key: 'value', label: '💎 Tariff Value for Money' },
      { key: 'musicNoise', label: '🌙 Quietness & Sleep Comfort' },
    ],
  },
  CAFE: {
    badgeIcon: Coffee,
    badgeLabel: 'Lane Vibe™ • Café Reputation & Ambience Pulse',
    subtitle:
      'Real-time guest ratings, café ambience scores, verified photo reviews, and direct owner responses.',
    personNoun: 'Guest',
    personPlural: 'Guests',
    qrBtnLabel: 'Café Vibe QR',
    addBtnLabel: 'Log Guest Review',
    verifiedBadge: 'Verified Visit',
    visitLabel: 'Table / Order Info',
    visitPlaceholder: 'e.g. Table 4 • Cappuccino & Croissant',
    defaultVisit: 'Dine-In Table • Verified Order',
    commentPlaceholder: 'What did the guest love about the coffee, food, music & café ambience?',
    syncChannels: 'HeyLane Map • Café Page • Google',
    qrDescription:
      'Print this QR standee for your café tables and billing counter to collect instant 5-star guest vibe ratings.',
    presetTags: [
      '☕ Great Coffee',
      '✨ Cozy Aesthetics',
      '🎵 Chill Playlist',
      '🧼 Clean Tables',
      '💎 Worth Every Rupee',
    ],
    dimensions: [
      { key: 'ambience', label: '🌟 Ambience & Aesthetics' },
      { key: 'service', label: '☕ Barista & Table Hospitality' },
      { key: 'cleanliness', label: '🧼 Cleanliness & Hygiene' },
      { key: 'value', label: '💎 Value for Money' },
      { key: 'musicNoise', label: '🎵 Music & Soundscape' },
    ],
  },
};

export default function LaneVibePage() {
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);
  const { businessCategory, getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch?.();

  const rawCategory = String(
    businessCategory ||
      user?.businessCategory ||
      user?.business?.category ||
      user?.memberships?.[0]?.business?.category ||
      (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : '') ||
      'CAFE',
  )
    .trim()
    .toUpperCase();

  // Detect active business vertical (Salon, Kirana, Hotel, Café)
  const activeVertical = useMemo(() => {
    if (pathname.startsWith('/salon')) return 'SALON';
    if (pathname.startsWith('/kirana')) return 'KIRANA';
    if (pathname.startsWith('/hotel')) return 'HOTEL';
    if (rawCategory.includes('SALON') || rawCategory.includes('SPA') || rawCategory.includes('PARLOUR') || rawCategory.includes('BEAUTY')) {
      return 'SALON';
    }
    if (rawCategory.includes('KIRANA') || rawCategory.includes('GROCERY') || rawCategory.includes('SUPERMARKET') || rawCategory.includes('RETAIL')) {
      return 'KIRANA';
    }
    if (isHotelStayCategory(rawCategory)) {
      return 'HOTEL';
    }
    return 'CAFE';
  }, [pathname, rawCategory]);

  const baseVCfg = VERTICAL_CONFIG[activeVertical] || VERTICAL_CONFIG.CAFE;
  const isHybridDining = isHybridFoodDiningCategory(rawCategory);
  const vCfg = useMemo(() => {
    if (activeVertical !== 'CAFE') return baseVCfg;
    return {
      ...baseVCfg,
      badgeLabel: brandFoodPanelText(baseVCfg.badgeLabel, rawCategory),
      subtitle: isHybridDining
        ? brandFoodPanelText('Real-time guest ratings, food & coffee quality scores, verified photo reviews, and direct owner responses.', rawCategory)
        : brandFoodPanelText(baseVCfg.subtitle, rawCategory),
      visitPlaceholder: isHybridDining ? 'e.g. Table 4 • Cappuccino, Pasta & Starter' : baseVCfg.visitPlaceholder,
      qrBtnLabel: brandFoodPanelText(baseVCfg.qrBtnLabel, rawCategory),
      commentPlaceholder: isHybridDining
        ? brandFoodPanelText('What did the guest love about the food, coffee, music & café ambience?', rawCategory)
        : brandFoodPanelText(baseVCfg.commentPlaceholder, rawCategory),
      syncChannels: brandFoodPanelText(baseVCfg.syncChannels, rawCategory),
      qrDescription: brandFoodPanelText(baseVCfg.qrDescription, rawCategory),
      presetTags: isHybridDining
        ? ['☕ Great Coffee & Food', '🍽️ Delicious Mains', '✨ Cozy Ambience', '🎵 Chill Playlist', '💎 Worth Every Rupee']
        : baseVCfg.presetTags,
    };
  }, [activeVertical, baseVCfg, isHybridDining, rawCategory]);
  const BadgeIcon = vCfg.badgeIcon;

  const [liveTenantName, setLiveTenantName] = useState('');
  useEffect(() => {
    const isPreview = typeof window !== 'undefined' && window.location.search.includes('themePreview=1');
    if (isPreview) return;
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token || token.startsWith('mock-')) return;
    httpClient
      .get('/tenancy/current')
      .then((res) => {
        const t = res?.data || res;
        if (t?.name) setLiveTenantName(t.name);
      })
      .catch(() => {});
  }, []);

  const businessDisplayName = useMemo(() => {
    const nonGenericBranch =
      activeBranch?.name &&
      !['main branch', 'primary branch', 'default branch'].includes(
        String(activeBranch.name).trim().toLowerCase(),
      )
        ? activeBranch.name
        : '';
    return (
      activeBranch?.metadata?.storefrontName?.trim() ||
      liveTenantName?.trim() ||
      user?.business?.name?.trim() ||
      user?.memberships?.[0]?.business?.name?.trim() ||
      user?.businessName?.trim() ||
      nonGenericBranch ||
      (activeVertical === 'SALON'
        ? 'Salon Lane Vibe™ & Reviews'
        : activeVertical === 'KIRANA'
        ? 'Store Lane Vibe™ & Reviews'
        : activeVertical === 'HOTEL'
        ? 'Hotel Lane Vibe™ & Reviews'
        : `${getFoodPanelBrand(rawCategory).shortName} Lane Vibe™ & Reviews`)
    );
  }, [activeBranch, liveTenantName, user, activeVertical, rawCategory]);

  const businessId = user?.businessId || user?.business?.id || activeBranch?.businessId;

  const [vibeData, setVibeData] = useState(EMPTY_VIBE_DATA);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedTag, setSelectedTag] = useState('ALL');
  const [sentimentFilter, setSentimentFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [activeReviewForReply, setActiveReviewForReply] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);

  const [newReviewModalOpen, setNewReviewModalOpen] = useState(false);
  const [newReview, setNewReview] = useState({
    guestName: '',
    rating: 5,
    stayDetails: vCfg.defaultVisit,
    comment: '',
    vibeTags: [vCfg.presetTags[0]],
    dimensionRatings: { ambience: 5, service: 5, cleanliness: 5, value: 5 },
  });

  useEffect(() => {
    setNewReview((prev) => ({
      ...prev,
      stayDetails: vCfg.defaultVisit,
      vibeTags: [vCfg.presetTags[0]],
    }));
  }, [activeVertical]);

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const isPreview = typeof window !== 'undefined' && window.location.search.includes('themePreview=1');
    fetchVibePulse(false);
    if (isPreview) return undefined;
    const interval = setInterval(() => fetchVibePulse(true), 12000);
    return () => clearInterval(interval);
  }, [businessId]);

  const fetchVibePulse = async (isPoll = false) => {
    if (!isPoll) {
      setLoading(true);
      setRefreshing(true);
    }
    setError(null);
    try {
      const res = await vibeApi.getVibeOverview(businessId);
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
    } catch (err) {
      if (!isPoll) {
        setError(err?.message || 'Unable to sync live reviews right now.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleOpenReplyModal = (review) => {
    setActiveReviewForReply(review);
    setReplyText(review.reply || '');
    setReplyModalOpen(true);
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !activeReviewForReply) return;
    setReplying(true);
    const ownerLabel = `${businessDisplayName} (Owner)`;
    try {
      const res = await vibeApi.postReply(activeReviewForReply.id, replyText, ownerLabel);
      if (res?.success || res) {
        setVibeData((prev) => ({
          ...prev,
          reviews: prev.reviews.map((r) =>
            r.id === activeReviewForReply.id
              ? {
                  ...r,
                  reply: replyText,
                  repliedAt: 'Just now',
                  repliedBy: ownerLabel,
                }
              : r,
          ),
        }));
        setReplyModalOpen(false);
        setActiveReviewForReply(null);
        setReplyText('');
      }
    } catch {
      // Optimistically apply locally if offline
      setVibeData((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === activeReviewForReply.id
            ? {
                ...r,
                reply: replyText,
                repliedAt: 'Just now',
                repliedBy: ownerLabel,
              }
            : r,
        ),
      }));
      setReplyModalOpen(false);
      setActiveReviewForReply(null);
      setReplyText('');
    } finally {
      setReplying(false);
    }
  };

  const handleApplyAiReply = (type) => {
    if (!activeReviewForReply) return;
    const name = activeReviewForReply.guestName || vCfg.personNoun;
    if (type === 'APPRECIATION') {
      setReplyText(
        `Thank you so much, ${name}! We're thrilled that you loved your experience and vibe at ${businessDisplayName}. Our team puts genuine care into every detail, and we look forward to welcoming you again soon!`,
      );
    } else if (type === 'RESOLUTION') {
      setReplyText(
        `Dear ${name}, thank you for sharing your honest feedback. We truly value your visit and apologize that part of your experience fell short of our standards. We have reviewed this with our team immediately and would love the chance to make it right on your next visit.`,
      );
    } else if (type === 'INVITATION') {
      setReplyText(
        `Warm greetings, ${name}! Thank you for your wonderful rating and kind words about our team and ambience. On your next visit to ${businessDisplayName}, please ask for your complimentary VIP loyalty perk!`,
      );
    }
  };

  const toggleNewReviewTag = (tag) => {
    setNewReview((prev) => {
      const exists = prev.vibeTags.includes(tag);
      const nextTags = exists
        ? prev.vibeTags.filter((t) => t !== tag)
        : [...prev.vibeTags, tag];
      return { ...prev, vibeTags: nextTags.length > 0 ? nextTags : [tag] };
    });
  };

  const handleAddReview = async () => {
    if (!newReview.guestName.trim() || !newReview.comment.trim()) return;
    const targetBizId = businessId || user?.business?.id || 'default-business';
    let createdReview = {
      id: `rev-${Date.now()}`,
      businessId: targetBizId,
      guestName: newReview.guestName.trim(),
      guestAvatar: '',
      rating: Number(newReview.rating),
      vibeScore: Number(newReview.rating),
      date: 'Just now',
      stayDetails: newReview.stayDetails || vCfg.defaultVisit,
      verified: true,
      sentiment: Number(newReview.rating) >= 4 ? 'POSITIVE' : 'NEGATIVE',
      vibeTags: newReview.vibeTags,
      dimensionRatings: newReview.dimensionRatings,
      comment: newReview.comment.trim(),
      photos: [],
      reply: null,
    };

    try {
      const saved = await vibeApi.submitNewReview({
        businessId: targetBizId,
        guestName: newReview.guestName.trim(),
        rating: Number(newReview.rating),
        stayDetails: newReview.stayDetails || vCfg.defaultVisit,
        comment: newReview.comment.trim(),
        vibeTags: newReview.vibeTags,
        dimensionRatings: newReview.dimensionRatings,
      });
      if (saved?.review) createdReview = saved.review;
    } catch {}

    setVibeData((prev) => {
      const updatedReviews = [createdReview, ...prev.reviews];
      const total = updatedReviews.length;
      const avg =
        total > 0
          ? Number(
              (
                updatedReviews.reduce((s, r) => s + Number(r.rating || 0), 0) / total
              ).toFixed(1),
            )
          : 0;
      const recPct =
        total > 0
          ? Math.round(
              (updatedReviews.filter((r) => Number(r.rating) >= 4).length / total) * 100,
            )
          : 0;

      // Update tag counts
      const tagMap = new Map();
      prev.popularVibeTags.forEach((t) => tagMap.set(t.tag, t.count));
      (createdReview.vibeTags || []).forEach((tg) => {
        tagMap.set(tg, (tagMap.get(tg) || 0) + 1);
      });
      const nextTags = Array.from(tagMap.entries()).map(([tag, count]) => ({ tag, count }));

      return {
        ...prev,
        overallScore: avg,
        totalReviews: total,
        recommendationRate: recPct,
        popularVibeTags: nextTags,
        reviews: updatedReviews,
      };
    });

    setNewReviewModalOpen(false);
    setNewReview({
      guestName: '',
      rating: 5,
      stayDetails: vCfg.defaultVisit,
      comment: '',
      vibeTags: [vCfg.presetTags[0]],
      dimensionRatings: { ambience: 5, service: 5, cleanliness: 5, value: 5 },
    });
  };

  const handleExportReport = () => {
    const rows = [
      ['Client/Guest', 'Rating', 'Sentiment', 'Details', 'Date', 'Tags', 'Comment', 'Owner Reply'],
      ...vibeData.reviews.map((r) => [
        `"${String(r.guestName || '').replace(/"/g, '""')}"`,
        r.rating,
        Number(r.rating) >= 4 ? 'POSITIVE' : 'NEGATIVE',
        `"${String(r.stayDetails || '').replace(/"/g, '""')}"`,
        `"${String(r.date || '')}"`,
        `"${(r.vibeTags || []).join(', ').replace(/"/g, '""')}"`,
        `"${String(r.comment || '').replace(/"/g, '""')}"`,
        `"${String(r.reply || '').replace(/"/g, '""')}"`,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Lane_Vibe_Report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const positiveReviews = vibeData.reviews.filter((r) => Number(r.rating) >= 4);
  const negativeReviews = vibeData.reviews.filter(
    (r) => Number(r.rating) < 4 || r.sentiment === 'NEGATIVE',
  );

  // Filtered reviews
  const filteredReviews = vibeData.reviews.filter((r) => {
    if (selectedTag !== 'ALL' && !(r.vibeTags || []).includes(selectedTag)) return false;
    if (sentimentFilter === 'POSITIVE' && Number(r.rating) < 4) return false;
    if (sentimentFilter === 'NEGATIVE' && Number(r.rating) >= 4 && r.sentiment !== 'NEGATIVE')
      return false;
    if (sentimentFilter === 'PHOTOS' && (!r.photos || r.photos.length === 0)) return false;
    if (sentimentFilter === 'PENDING_REPLY' && r.reply) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = String(r.guestName || '').toLowerCase().includes(q);
      const matchComment = String(r.comment || '').toLowerCase().includes(q);
      const matchTag = (r.vibeTags || []).some((t) => t.toLowerCase().includes(q));
      if (!matchName && !matchComment && !matchTag) return false;
    }
    return true;
  });

  const targetBizId = businessId || user?.business?.id || 'business';
  const vibeShareUrl = `${
    typeof window !== 'undefined' ? window.location.origin : 'https://app.heylane.in'
  }/vibe/${encodeURIComponent(targetBizId)}`;
  const repliedCount = vibeData.reviews.filter((r) => Boolean(r.reply)).length;
  const replyRate =
    vibeData.reviews.length > 0 ? Math.round((repliedCount / vibeData.reviews.length) * 100) : 0;
  const verifiedCount = vibeData.reviews.filter((r) => r.verified).length;

  const copyVibeLink = () => {
    navigator.clipboard.writeText(vibeShareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const getInitials = (name = '') =>
    String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'CL';

  return (
    <div className="space-y-4 pb-12 text-[#2B1409]">
      {/* Optional Sync Warning */}
      {error && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 flex items-center justify-between text-xs text-amber-800 font-medium">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchVibePulse(false)}
            className="px-3 py-1 rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-700 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* ──────────────── ROW 1: CLEAN UNIFIED PAGE HEADER (NO DARK GREEN BANNER) ──────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pt-0.5 pb-3 border-b border-[#EFE2D3]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF3E6] border border-[#F5D8BC] text-[11px] font-extrabold text-[#C25216] mb-1.5">
            <BadgeIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{vCfg.badgeLabel}</span>
          </div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#331507] flex items-center gap-2">
            <span>{businessDisplayName}</span>
            {refreshing && (
              <RefreshCw
                className="w-4 h-4 text-[#C25216] animate-spin ml-1"
                title="Syncing Lane Vibe..."
              />
            )}
          </h1>
          <p className="text-[13px] text-[#6F5444] font-medium mt-0.5 max-w-2xl">
            {vCfg.subtitle}
          </p>
        </div>

        {/* Right Controls: Refresh, QR Standee, Log Review */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchVibePulse(false)}
            disabled={loading}
            className="h-10 px-3 rounded-xl bg-[#FFFDFB] border border-[#E8D7C6] hover:bg-[#FAF4EC] flex items-center gap-1.5 text-xs font-bold text-[#3B1A0B] shadow-2xs transition-colors cursor-pointer"
            title="Refresh Live Vibe Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#C25216] ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            className="h-10 px-3.5 rounded-xl bg-[#FFFDFB] border border-[#E8D7C6] hover:bg-[#FAF4EC] flex items-center gap-2 text-xs font-bold text-[#3B1A0B] shadow-2xs transition-colors cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-[#C25216]" />
            <span>{vCfg.qrBtnLabel}</span>
          </button>

          {activeVertical !== 'CAFE' && (
<button
            type="button"
            onClick={() => setNewReviewModalOpen(true)}
            className="h-10 px-4 rounded-xl bg-[#6E2E0B] text-white flex items-center gap-1.5 text-xs font-extrabold shadow-sm hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{vCfg.addBtnLabel}</span>
          </button>
)}
        </div>
      </div>

      {/* ──────────────── ROW 2: 4 ALIGNED PULSE KPI CARDS (MATCHING OWNER PANEL STYLE) ──────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* 1. Overall Vibe Score */}
        <div className="rounded-2xl bg-gradient-to-br from-[#FFF6EC] to-[#FDEBD7] border border-[#F4D6B6] p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#5C3A24]">Overall Vibe Score</div>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-black text-[#1F0E05] tracking-tight">
                  {vibeData.overallScore}
                </span>
                <span className="text-xs font-bold text-[#7D6252]">/ 5.0</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/80 border border-[#F0CCA6] flex items-center justify-center text-[#D97706] shrink-0">
              <Star className="w-5 h-5 fill-[#F59E0B] text-[#D97706]" />
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-3.5 h-3.5 ${
                  i < Math.round(Number(vibeData.overallScore || 0))
                    ? 'fill-[#F59E0B] text-[#F59E0B]'
                    : 'text-[#D6C3B3]'
                }`}
              />
            ))}
            <span className="text-[11px] font-bold text-[#6F5444] ml-1.5 truncate">
              {vibeData.totalReviews > 0
                ? `${vibeData.totalReviews} verified ${
                    vibeData.totalReviews === 1 ? 'review' : 'reviews'
                  }`
                : 'No reviews yet'}
            </span>
          </div>
        </div>

        {/* 2. Client / Guest Recommendation */}
        <div className="rounded-2xl bg-gradient-to-br from-[#EEFAF3] to-[#DCF4E6] border border-[#BDE7CE] p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#27563B]">
                {vCfg.personNoun} Recommendation
              </div>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-black text-[#0F2E1C] tracking-tight">
                  {vibeData.recommendationRate}%
                </span>
                <TrendingUp className="w-4 h-4 text-[#15803D]" />
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/80 border border-[#B2E2C6] flex items-center justify-center text-[#15803D] shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2.5 text-[11px] font-bold text-[#27563B]">
            Based on {vibeData.totalReviews} verified{' '}
            {vibeData.totalReviews === 1 ? 'review' : 'reviews'}
          </div>
        </div>

        {/* 3. Owner Reply Rate */}
        <div className="rounded-2xl bg-gradient-to-br from-[#F5F1FF] to-[#EAE2FF] border border-[#D8CAFF] p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#463366]">Owner Reply Rate</div>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-black text-[#1E1035] tracking-tight">
                  {replyRate}%
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/80 border border-[#D2C0FF] flex items-center justify-center text-[#5B21B6] shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2.5 text-[11px] font-bold text-[#463366]">
            {repliedCount} of {vibeData.reviews.length} reviews replied
          </div>
        </div>

        {/* 4. Discovery & Public Sync */}
        <div
          onClick={() => setQrModalOpen(true)}
          className="rounded-2xl bg-gradient-to-br from-[#EDF5FF] to-[#DCEBFF] border border-[#BFD9FF] p-4 shadow-2xs flex flex-col justify-between cursor-pointer hover:shadow-md transition-all"
          title="Click to open printable Vibe QR Standee"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#284777]">Public Discovery Sync</div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xl font-black text-[#0F2342] tracking-tight">Live Sync</span>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/80 border border-[#B3D2FF] flex items-center justify-center text-[#1D4ED8] shrink-0">
              <LaneVibeIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2.5 text-[11px] font-bold text-[#284777] truncate">
            {vCfg.syncChannels}
          </div>
        </div>
      </div>

      {/* ──────────────── ROW 3: 5 VIBE DIMENSIONS + POPULAR VIBE CLOUD ──────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 4 cols: 5 Vibe Dimensions Breakdown */}
        <div className="lg:col-span-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C25216]" />
                <span>Vibe Dimensions</span>
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFF3E6] text-[#C25216] border border-[#F5D8BC]">
                Verified Ratings
              </span>
            </div>

            <div className="space-y-4">
              {vCfg.dimensions.map((dim) => {
                const rawVal = Number(vibeData.breakdown?.[dim.key] ?? 0);
                const pct = Math.min(100, Math.max(0, (rawVal / 5) * 100));
                const barColor =
                  rawVal >= 4.5
                    ? 'bg-[#16A34A]'
                    : rawVal >= 4.0
                    ? 'bg-[#EA6C1E]'
                    : rawVal > 0
                    ? 'bg-[#F59E0B]'
                    : 'bg-[#E5D5C5]';
                return (
                  <div key={dim.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#5C3D28]">
                      <span>{dim.label}</span>
                      <span className="font-extrabold text-[#2B1409]">{rawVal} / 5.0</span>
                    </div>
                    <div className="h-2 w-full bg-[#F5ECE2] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-3.5 border-t border-[#F2E6DA] flex items-center justify-between text-xs text-[#7D6252]">
            <span>
              Aggregated from {vibeData.totalReviews}{' '}
              {vibeData.totalReviews === 1 ? 'review' : 'reviews'}
            </span>
            <button
              type="button"
              onClick={handleExportReport}
              className="inline-flex items-center gap-1 text-[#C25216] font-bold hover:underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Report</span>
            </button>
          </div>
        </div>

        {/* Right 8 cols: Popular Vibe Cloud & Sentiment Summary */}
        <div className="lg:col-span-8 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#C25216]" />
                  <span>Popular Vibe Cloud</span>
                </h2>
                <p className="text-xs text-[#7D6252] mt-0.5">
                  Select a vibe tag to filter {vCfg.personNoun.toLowerCase()} reviews and uncover sentiment trends.
                </p>
              </div>
              {selectedTag !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedTag('ALL')}
                  className="text-xs text-[#C25216] hover:underline font-bold cursor-pointer"
                >
                  Clear Vibe Filter
                </button>
              )}
            </div>

            {/* Vibe Badges Grid */}
            <div className="flex flex-wrap gap-2 mt-3">
              <button
                type="button"
                onClick={() => setSelectedTag('ALL')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                  selectedTag === 'ALL'
                    ? 'bg-[#6E2E0B] text-white border-transparent shadow-xs'
                    : 'bg-[#FAF4EC] text-[#3B1A0B] border-[#E8D7C6] hover:bg-[#FFF3E6]'
                }`}
              >
                All Vibes ({vibeData.totalReviews})
              </button>

              {vibeData.popularVibeTags.length > 0
                ? vibeData.popularVibeTags.map((v, i) => {
                    const isActive = selectedTag === v.tag;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelectedTag(isActive ? 'ALL' : v.tag)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#6E2E0B] text-white border-transparent shadow-xs'
                            : 'bg-[#FFFDFB] text-[#3B1A0B] border-[#E8D7C6] hover:bg-[#FAF4EC]'
                        }`}
                      >
                        <span>{v.tag}</span>
                        <CountBadge count={v.count}
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                            isActive ? 'bg-white/20 text-white' : 'bg-[#F5ECE2] text-[#6F5444]'
                          }`}
                         />
                      </button>
                    );
                  })
                : vCfg.presetTags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-dashed border-[#E8D7C6] bg-[#FAF4EC] text-[#7D6252]"
                    >
                      <span>{tag}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/80 font-bold">
                        0
                      </span>
                    </span>
                  ))}
            </div>
          </div>

          {/* Bottom 3 Summary Tiles */}
          <div className="mt-6 pt-4 border-t border-[#F2E6DA] grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-[#FAF4EC] border border-[#EFE2D3]">
              <div className="text-xl font-black text-[#15803D]">{positiveReviews.length}</div>
              <div className="text-[11px] font-semibold text-[#6F5444]">Positive Vibe</div>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF4EC] border border-[#EFE2D3]">
              <div className="text-xl font-black text-[#DC2626]">{negativeReviews.length}</div>
              <div className="text-[11px] font-semibold text-[#6F5444]">Negative Vibe</div>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF4EC] border border-[#EFE2D3]">
              <div className="text-xl font-black text-[#2B1409]">{verifiedCount}</div>
              <div className="text-[11px] font-semibold text-[#6F5444]">
                Verified {vCfg.personPlural}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ──────────────── ROW 4: POSITIVE VS NEGATIVE QUICK FILTER SPLIT ──────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => setSentimentFilter(sentimentFilter === 'POSITIVE' ? 'ALL' : 'POSITIVE')}
          className={`text-left rounded-2xl p-4 border transition-all flex items-center justify-between cursor-pointer ${
            sentimentFilter === 'POSITIVE'
              ? 'bg-[#ECFDF3] border-[#22C55E] ring-2 ring-[#22C55E]/20 shadow-xs'
              : 'bg-[#FFFDFB] border-[#EFE2D3] hover:border-[#86EFAC]'
          }`}
        >
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#15803D]">
              Positive Vibe (4–5 ★)
            </span>
            <div className="text-2xl font-black text-[#2B1409] mt-0.5">
              {positiveReviews.length}{' '}
              <span className="text-xs font-semibold text-[#7D6252]">
                happy {vCfg.personPlural.toLowerCase()}
              </span>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0] text-xs font-extrabold">
            {vibeData.reviews.length > 0
              ? Math.round((positiveReviews.length / vibeData.reviews.length) * 100)
              : 0}
            % Positive
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSentimentFilter(sentimentFilter === 'NEGATIVE' ? 'ALL' : 'NEGATIVE')}
          className={`text-left rounded-2xl p-4 border transition-all flex items-center justify-between cursor-pointer ${
            sentimentFilter === 'NEGATIVE'
              ? 'bg-[#FFE4E6] border-[#F43F5E] ring-2 ring-[#F43F5E]/20 shadow-xs'
              : 'bg-[#FFFDFB] border-[#EFE2D3] hover:border-[#FDA4AF]'
          }`}
        >
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#BE123C]">
              Negative Vibe (1–3 ★) — Owner Attention
            </span>
            <div className="text-2xl font-black text-[#2B1409] mt-0.5">
              {negativeReviews.length}{' '}
              <span className="text-xs font-semibold text-[#7D6252]">needs owner action</span>
            </div>
          </div>
          <CountBadge count={negativeReviews.filter((r) => !r.reply).length} className="px-3 py-1 rounded-full bg-[#FFE4E6] text-[#9F1239] border border-[#FECDD3] text-xs font-extrabold">
            {negativeReviews.filter((r) => !r.reply).length} Unreplied
          </CountBadge>
        </button>
      </div>

      {/* ──────────────── ROW 5: REVIEWS FEED & FILTER TOOLBAR ──────────────── */}
      <div className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-[0_4px_18px_rgba(74,35,15,0.04)] overflow-hidden">
        {/* Controls Toolbar */}
        <div className="p-4 sm:p-5 border-b border-[#EFE2D3] flex flex-col md:flex-row items-center justify-between gap-3.5">
          {/* Sentiment Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 no-scrollbar">
            {[
              { id: 'ALL', label: `All Vibe ${countSuffix(vibeData.reviews.length)}` },
              { id: 'POSITIVE', label: `⭐ Positive ${countSuffix(positiveReviews.length)}` },
              { id: 'NEGATIVE', label: `⚠️ Negative ${countSuffix(negativeReviews.length)}` },
              { id: 'PHOTOS', label: '📷 With Photos' },
              { id: 'PENDING_REPLY', label: '💬 Awaiting Reply' },
            ].map((tab) => {
              const active = sentimentFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSentimentFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#6E2E0B] text-white border-transparent shadow-2xs'
                      : 'bg-[#FAF4EC] text-[#5C3D28] border-[#E8D7C6] hover:bg-[#FFF3E6]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8C6D5B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search reviews, ${vCfg.personPlural.toLowerCase()}, or tags...`}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#E8D7C6] bg-[#FAF4EC] text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:border-[#C87941]"
            />
          </div>
        </div>

        {/* Reviews Feed */}
        <div className="divide-y divide-[#F2E6DA]">
          {filteredReviews.length === 0 ? (
            <div className="p-12 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-[#FAF4EC] border border-[#E8D7C6] flex items-center justify-center mx-auto text-[#C25216]">
                <MessageSquare className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-[#2B1409]">
                {vibeData.reviews.length === 0
                  ? `No ${vCfg.personNoun} Vibe Reviews Logged Yet`
                  : 'No Matching Reviews Found'}
              </h3>
              <p className="text-xs text-[#7D6252] max-w-md mx-auto">
                {vibeData.reviews.length === 0
                  ? `Share your ${vCfg.qrBtnLabel} at reception or log a walk-in ${vCfg.personNoun.toLowerCase()} review to build your reputation score.`
                  : 'Try clearing the active vibe filter or searching with another keyword.'}
              </p>
              <div className="pt-2 flex items-center justify-center gap-2.5">
                {vibeData.reviews.length === 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setQrModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-[#FAF4EC] border border-[#E8D7C6] text-xs font-bold text-[#3B1A0B] hover:bg-[#FFF3E6] cursor-pointer"
                    >
                      Show {vCfg.qrBtnLabel}
                    </button>
                    {activeVertical !== 'CAFE' && (
<button
                      type="button"
                      onClick={() => setNewReviewModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-[#6E2E0B] text-white text-xs font-extrabold hover:opacity-95 cursor-pointer"
                    >
                      + {vCfg.addBtnLabel}
                    </button>
)}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTag('ALL');
                      setSentimentFilter('ALL');
                      setSearchQuery('');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#FAF4EC] border border-[#E8D7C6] text-xs font-bold text-[#3B1A0B] hover:bg-[#FFF3E6] cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            filteredReviews.map((rev) => (
              <div
                key={rev.id}
                className="p-5 sm:p-6 hover:bg-[#FAF4EC]/45 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  {/* Reviewer Info */}
                  <div className="flex items-start gap-3">
                    {rev.guestAvatar ? (
                      <img
                        src={rev.guestAvatar}
                        alt={rev.guestName}
                        className="h-10 w-10 rounded-full object-cover border border-[#E8D7C6] shadow-2xs shrink-0"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-[#6E2E0B] text-white flex items-center justify-center text-xs font-extrabold shrink-0 shadow-2xs">
                        {getInitials(rev.guestName)}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-[#2B1409]">
                          {rev.guestName}
                        </span>
                        {rev.verified && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#ECFDF3] text-[#15803D] border border-[#BBF7D0]">
                            <ShieldCheck className="h-3 w-3" />
                            {vCfg.verifiedBadge}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#7D6252] mt-0.5">
                        {rev.stayDetails || vCfg.defaultVisit} •{' '}
                        <span className="opacity-80">{rev.date}</span>
                      </div>
                    </div>
                  </div>

                  {/* Star Rating Pill */}
                  <div className="flex items-center gap-1 bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1 rounded-xl self-start">
                    <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
                    <span className="text-sm font-black text-[#92400E]">
                      {Number(rev.rating || 5).toFixed(1)}
                    </span>
                  </div>
                </div>

                {/* Vibe Tags */}
                {rev.vibeTags && rev.vibeTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {rev.vibeTags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#FFF3E6] text-[#C25216] border border-[#F5D8BC]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Review Body */}
                <p className="mt-3 text-sm text-[#2B1409] leading-relaxed">{rev.comment}</p>

                {/* Attached Photos */}
                {rev.photos && rev.photos.length > 0 && (
                  <div className="flex items-center gap-3 mt-3 overflow-x-auto pb-1">
                    {rev.photos.map((photo, pIdx) => (
                      <img
                        key={pIdx}
                        src={photo}
                        alt="Review attachment"
                        className="h-20 w-28 rounded-xl object-cover border border-[#E8D7C6] shadow-2xs hover:scale-105 transition-transform cursor-pointer"
                      />
                    ))}
                  </div>
                )}

                {/* Owner Reply Block */}
                {rev.reply ? (
                  <div className="mt-4 rounded-xl bg-[#FAF4EC] p-4 border-l-4 border-l-[#C87941] border border-[#E8D7C6]">
                    <div className="flex items-center justify-between text-xs text-[#7D6252] mb-1">
                      <span className="font-extrabold text-[#C25216] flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {rev.repliedBy || `${businessDisplayName} (Owner)`}
                      </span>
                      <span>{rev.repliedAt}</span>
                    </div>
                    <p className="text-xs text-[#2B1409] leading-relaxed">{rev.reply}</p>
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleOpenReplyModal(rev)}
                        className="text-[11px] text-[#C25216] hover:underline font-bold cursor-pointer"
                      >
                        Edit Reply
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex items-center justify-between pt-2">
                    <span className="text-xs text-[#B45309] flex items-center gap-1 font-semibold">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Awaiting owner reply
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenReplyModal(rev)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] border border-[#F5D8BC] hover:opacity-90 transition-all cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>Reply as Owner</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* ──────────────── MODAL 1: REPLY AS OWNER MODAL ──────────────── */}
      {replyModalOpen && activeReviewForReply && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-xl rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-[#EFE2D3] flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#2B1409]">
                  Reply to {activeReviewForReply.guestName}
                </h3>
                <p className="text-xs text-[#7D6252]">
                  {activeReviewForReply.stayDetails || vCfg.defaultVisit} • Rating:{' '}
                  {activeReviewForReply.rating}★
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplyModalOpen(false)}
                className="p-1.5 rounded-xl text-[#7D6252] hover:bg-[#FAF4EC] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Original Review Snippet */}
              <div className="p-3.5 bg-[#FAF4EC] rounded-xl text-xs text-[#5C3D28] italic border border-[#E8D7C6]">
                &ldquo;{activeReviewForReply.comment}&rdquo;
              </div>

              {/* AI Smart Reply Templates */}
              <div>
                <label className="text-xs font-extrabold text-[#3B1A0B] mb-2 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#C25216]" />
                  <span>Smart Suggested Owner Replies</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyAiReply('APPRECIATION')}
                    className="text-xs px-3 py-1.5 rounded-xl bg-[#ECFDF3] text-[#15803D] border border-[#BBF7D0] hover:bg-[#DCFCE7] font-bold cursor-pointer"
                  >
                    ✨ Warm Appreciation
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyAiReply('INVITATION')}
                    className="text-xs px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] border border-[#F5D8BC] hover:opacity-90 font-bold cursor-pointer"
                  >
                    🎁 VIP Return Perk
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyAiReply('RESOLUTION')}
                    className="text-xs px-3 py-1.5 rounded-xl bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A] hover:bg-[#FEF3C7] font-bold cursor-pointer"
                  >
                    🛠️ Apology & Care
                  </button>
                </div>
              </div>

              {/* Text Area */}
              <div>
                <label className="text-xs font-bold text-[#3B1A0B] block mb-1.5">
                  Official Owner Response (Public on Storefront)
                </label>
                <textarea
                  rows={4}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Write your reply to ${activeReviewForReply.guestName}...`}
                  className="w-full p-3 text-xs rounded-xl border border-[#E8D7C6] bg-[#FFFDFB] text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:border-[#C87941] leading-relaxed"
                />
              </div>
            </div>

            <div className="p-4 bg-[#FAF4EC] border-t border-[#EFE2D3] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReplyModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#6F5444] hover:bg-black/[0.04] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendReply}
                disabled={replying || !replyText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6E2E0B] text-white text-xs font-extrabold transition-all disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{replying ? 'Publishing...' : 'Publish Official Reply'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────── MODAL 2: LOG VERIFIED CLIENT / GUEST REVIEW ──────────────── */}
      {newReviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-[#EFE2D3] flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#2B1409]">{vCfg.addBtnLabel}</h3>
                <p className="text-xs text-[#7D6252]">
                  Record a walk-in or counter {vCfg.personNoun.toLowerCase()} feedback card.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewReviewModalOpen(false)}
                className="p-1.5 rounded-xl text-[#7D6252] hover:bg-[#FAF4EC] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[74vh] overflow-y-auto">
              <div>
                <label className="text-xs font-bold text-[#3B1A0B] block mb-1">
                  {vCfg.personNoun} Name
                </label>
                <input
                  type="text"
                  value={newReview.guestName}
                  onChange={(e) => setNewReview({ ...newReview, guestName: e.target.value })}
                  placeholder="e.g. Ananya Mohanty"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#E8D7C6] bg-[#FFFDFB] text-[#2B1409] focus:outline-none focus:border-[#C87941]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#3B1A0B] block mb-1">
                  Overall Star Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setNewReview({ ...newReview, rating: s })}
                      className="p-1 focus:outline-none cursor-pointer"
                    >
                      <Star
                        className={`h-6 w-6 transition-transform hover:scale-110 ${
                          s <= newReview.rating
                            ? 'fill-[#F59E0B] text-[#F59E0B]'
                            : 'text-[#D6C3B3]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-extrabold text-[#2B1409] ml-2">
                    {newReview.rating}.0 / 5.0
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#3B1A0B] block mb-1">
                  {vCfg.visitLabel}
                </label>
                <input
                  type="text"
                  value={newReview.stayDetails}
                  onChange={(e) => setNewReview({ ...newReview, stayDetails: e.target.value })}
                  placeholder={vCfg.visitPlaceholder}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#E8D7C6] bg-[#FFFDFB] text-[#2B1409] focus:outline-none focus:border-[#C87941]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#3B1A0B] block mb-1.5">
                  Highlight Vibe Tags
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {vCfg.presetTags.map((tg) => {
                    const selected = newReview.vibeTags.includes(tg);
                    return (
                      <button
                        key={tg}
                        type="button"
                        onClick={() => toggleNewReviewTag(tg)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#6E2E0B] text-white border-transparent'
                            : 'bg-[#FAF4EC] text-[#5C3D28] border-[#E8D7C6]'
                        }`}
                      >
                        {tg}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#3B1A0B] block mb-1">
                  {vCfg.personNoun} Feedback / Comments
                </label>
                <textarea
                  rows={3}
                  value={newReview.comment}
                  onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                  placeholder={vCfg.commentPlaceholder}
                  className="w-full p-3 text-xs rounded-xl border border-[#E8D7C6] bg-[#FFFDFB] text-[#2B1409] focus:outline-none focus:border-[#C87941]"
                />
              </div>
            </div>

            <div className="p-4 bg-[#FAF4EC] border-t border-[#EFE2D3] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setNewReviewModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#6F5444] hover:bg-black/[0.04] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddReview}
                disabled={!newReview.guestName.trim() || !newReview.comment.trim()}
                className="px-4 py-2 rounded-xl bg-[#6E2E0B] text-white text-xs font-extrabold transition-all disabled:opacity-50 cursor-pointer"
              >
                Save Verified Review
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────── MODAL 3: PRINTABLE VIBE QR STANDEE ──────────────── */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-sm rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-2xl overflow-hidden text-center p-6">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="p-1.5 rounded-xl text-[#7D6252] hover:bg-[#FAF4EC] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mx-auto h-14 w-14 rounded-2xl bg-[#FFF3E6] border border-[#F5D8BC] flex items-center justify-center text-[#C25216] mb-3">
              <QrCode className="h-7 w-7" />
            </div>

            <h3 className="text-lg font-extrabold text-[#2B1409]">{vCfg.qrBtnLabel} Standee</h3>
            <p className="text-xs text-[#6F5444] mt-1">{vCfg.qrDescription}</p>

            <div className="mt-5 mx-auto p-4 bg-white border border-[#EFE2D3] rounded-2xl shadow-inner w-48 h-48 flex flex-col items-center justify-center">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                  vibeShareUrl,
                )}`}
                alt="Lane Vibe QR Code"
                className="h-36 w-36"
              />
            </div>

            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={copyVibeLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF4EC] border border-[#E8D7C6] hover:bg-[#FFF3E6] text-xs font-bold text-[#3B1A0B] transition-all cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedLink ? 'Copied!' : 'Copy Review Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6E2E0B] text-white text-xs font-extrabold transition-all cursor-pointer"
              >
                <span>Print Standee</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
