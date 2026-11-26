import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  Sparkles,
  Star,
  MessageSquare,
  ThumbsUp,
  Filter,
  Search,
  Share2,
  Send,
  Plus,
  CheckCircle2,
  AlertCircle,
  Camera,
  QrCode,
  Copy,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Heart,
  TrendingUp,
  Volume2,
  ShieldCheck,
  RefreshCw,
  X,
  MessageCircle,
  Sliders,
  Sparkle,
  Award
} from 'lucide-react';
import { vibeApi, EMPTY_VIBE_DATA } from '../api/vibeApi';

export default function LaneVibePage() {
  const user = useAuthStore((s) => s.user);
  const activeBranch = useMockSessionStore((s) => s.getActiveBranch?.());
  const businessDisplayName = activeBranch?.name || user?.businessName || 'Your Business';
  const businessId = user?.businessId || user?.business?.id || activeBranch?.businessId;

  const [vibeData, setVibeData] = useState(EMPTY_VIBE_DATA);
  const [loading, setLoading] = useState(false);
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
    stayDetails: 'Deluxe Suite • Direct Booking',
    comment: '',
    vibeTags: ['✨ Cozy Aesthetics'],
    dimensionRatings: { ambience: 5, service: 5, cleanliness: 5, value: 5 }
  });
  
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    fetchVibePulse(false);
    const interval = setInterval(() => fetchVibePulse(true), 10000);
    return () => clearInterval(interval);
  }, [businessId]);

  const fetchVibePulse = async (isPoll = false) => {
    if (!isPoll) setLoading(true);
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
      setError(err?.message || 'Failed to load live vibe data');
    } finally {
      setLoading(false);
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
    try {
      const res = await vibeApi.postReply(activeReviewForReply.id, replyText);
      if (res.success) {
        setVibeData((prev) => ({
          ...prev,
          reviews: prev.reviews.map((r) =>
            r.id === activeReviewForReply.id
              ? {
                  ...r,
                  reply: replyText,
                  repliedAt: 'Just now',
                  repliedBy: 'Duty Manager (You)'
                }
              : r
          )
        }));
        setReplyModalOpen(false);
        setActiveReviewForReply(null);
        setReplyText('');
      }
    } catch {
      // silent
    } finally {
      setReplying(false);
    }
  };

  const handleApplyAiReply = (type) => {
    if (!activeReviewForReply) return;
    const name = activeReviewForReply.guestName;
    if (type === 'APPRECIATION') {
      setReplyText(`Thank you so much, ${name}! We're thrilled that you had such a wonderful experience and loved our vibe. Our team puts heart and soul into every detail. We look forward to welcoming you back soon!`);
    } else if (type === 'RESOLUTION') {
      setReplyText(`Dear ${name}, thank you for your candid feedback. We deeply value your comments and apologize if your experience was not up to our usual standard. We have briefed our team and made immediate corrections. Please reach out to us at frontdesk@heylane.in so we can make this right.`);
    } else if (type === 'INVITATION') {
      setReplyText(`Namaste ${name}! We are honored by your high praise and kind words about our staff and ambience. Next time you visit Puri, please enjoy a complimentary welcome dessert on us!`);
    }
  };

  const handleAddReview = async () => {
    if (!newReview.guestName || !newReview.comment) return;
    const targetBizId = businessId || user?.business?.id || 'default-business';
    let createdReview = {
      id: `rev-${Date.now()}`,
      businessId: targetBizId,
      guestName: newReview.guestName,
      guestAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
      rating: Number(newReview.rating),
      vibeScore: Number(newReview.rating),
      date: 'Just now',
      stayDetails: newReview.stayDetails,
      verified: true,
      sentiment: Number(newReview.rating) >= 4 ? 'POSITIVE' : 'NEGATIVE',
      vibeTags: newReview.vibeTags,
      dimensionRatings: newReview.dimensionRatings,
      comment: newReview.comment,
      photos: [],
      reply: null
    };

    try {
      const saved = await vibeApi.submitNewReview({
        businessId: targetBizId,
        guestName: newReview.guestName,
        rating: Number(newReview.rating),
        stayDetails: newReview.stayDetails,
        comment: newReview.comment,
        vibeTags: newReview.vibeTags,
        dimensionRatings: newReview.dimensionRatings,
      });
      if (saved?.review) createdReview = saved.review;
    } catch {}

    setVibeData((prev) => ({
      ...prev,
      totalReviews: prev.totalReviews + 1,
      reviews: [createdReview, ...prev.reviews]
    }));

    setNewReviewModalOpen(false);
    setNewReview({
      guestName: '',
      rating: 5,
      stayDetails: 'Deluxe Suite • Direct Booking',
      comment: '',
      vibeTags: ['✨ Ocean View Balconies'],
      dimensionRatings: { ambience: 5, service: 5, cleanliness: 5, value: 5 }
    });
  };

  const positiveReviews = vibeData.reviews.filter((r) => Number(r.rating) >= 4);
  const negativeReviews = vibeData.reviews.filter((r) => Number(r.rating) < 4 || r.sentiment === 'NEGATIVE');

  // Filtered reviews
  const filteredReviews = vibeData.reviews.filter((r) => {
    if (selectedTag !== 'ALL' && !r.vibeTags.includes(selectedTag)) return false;
    if (sentimentFilter === 'POSITIVE' && Number(r.rating) < 4) return false;
    if (sentimentFilter === 'NEGATIVE' && Number(r.rating) >= 4 && r.sentiment !== 'NEGATIVE') return false;
    if (sentimentFilter === 'PHOTOS' && (!r.photos || r.photos.length === 0)) return false;
    if (sentimentFilter === 'PENDING_REPLY' && r.reply) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = r.guestName.toLowerCase().includes(q);
      const matchComment = r.comment.toLowerCase().includes(q);
      const matchTag = r.vibeTags.some((t) => t.toLowerCase().includes(q));
      if (!matchName && !matchComment && !matchTag) return false;
    }
    return true;
  });

  const getDimensionColor = (val) => {
    if (val >= 4.8) return 'bg-emerald-500';
    if (val >= 4.5) return 'bg-teal-500';
    if (val >= 4.0) return 'bg-blue-500';
    return 'bg-amber-500';
  };

  const targetBizId = businessId || user?.business?.id || 'business';
  const vibeShareUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://app.heylane.in'}/vibe/${encodeURIComponent(targetBizId)}`;
  const repliedCount = vibeData.reviews.filter((r) => Boolean(r.reply)).length;
  const replyRate = vibeData.reviews.length > 0 ? Math.round((repliedCount / vibeData.reviews.length) * 100) : 0;
  const verifiedCount = vibeData.reviews.filter((r) => r.verified).length;

  const copyVibeLink = () => {
    navigator.clipboard.writeText(vibeShareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="cafe-discovery-page space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 p-6 md:p-8 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <div className="absolute right-48 -bottom-16 h-48 w-48 rounded-full bg-indigo-500/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-xs font-semibold text-teal-300 mb-3 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-teal-300 animate-pulse" />
              LANE VIBE™ • GUEST REPUTATION & AMBIENCE INTELLIGENCE
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              {businessDisplayName}
            </h1>
            <p className="mt-1 text-sm text-slate-300 max-w-2xl">
              Real-time guest sentiment, aesthetic vibe dimensions, verified photo reviews, and multi-channel reputation analytics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setQrModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-all shadow-sm"
            >
              <QrCode className="h-4 w-4 text-teal-300" />
              Guest Vibe QR
            </button>
            <button
              onClick={() => setNewReviewModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition-all shadow-lg shadow-teal-500/25"
            >
              <Plus className="h-4 w-4" />
              Log Guest Review
            </button>
          </div>
        </div>

        {/* Pulse Score Cards Grid */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-white/10 pt-6">
          <div className="bg-white/5 rounded-xl p-4 backdrop-blur-sm border border-white/5">
            <div className="text-xs text-slate-400 font-medium">Overall Vibe Score</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black text-teal-300">{vibeData.overallScore}</span>
              <span className="text-xs text-slate-400 font-semibold">/ 5.0</span>
            </div>
            <div className="flex items-center gap-1 mt-1">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`h-3.5 w-3.5 ${
                    i < Math.round(Number(vibeData.overallScore || 0))
                      ? 'fill-teal-400 text-teal-400'
                      : 'text-slate-600'
                  }`}
                />
              ))}
              <span className="text-xs text-teal-300 font-bold ml-1.5">
                {vibeData.totalReviews > 0
                  ? `${vibeData.totalReviews} verified ${vibeData.totalReviews === 1 ? 'review' : 'reviews'}`
                  : 'No reviews yet'}
              </span>
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-4 backdrop-blur-sm border border-white/5">
            <div className="text-xs text-slate-400 font-medium">Guest Recommendation</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black text-emerald-400">{vibeData.recommendationRate}%</span>
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-xs text-slate-300 mt-1">
              Based on {vibeData.totalReviews} verified {vibeData.totalReviews === 1 ? 'review' : 'reviews'}
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-4 backdrop-blur-sm border border-white/5">
            <div className="text-xs text-slate-400 font-medium">Manager Reply Rate</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black text-indigo-300">{replyRate}%</span>
              <CheckCircle2 className="h-4 w-4 text-indigo-300" />
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {repliedCount} of {vibeData.reviews.length} replied
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-4 backdrop-blur-sm border border-white/5">
            <div className="text-xs text-slate-400 font-medium">Google & OTA Sync</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-bold text-white">Live Sync</span>
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
            </div>
            <div className="text-xs text-teal-200 mt-1">GMB • MakeMyTrip • Agoda</div>
          </div>
        </div>
      </div>

      {/* 5 Vibe Dimension Analytics Bar & Vibe Tag Cloud */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: 5 Dimensions Breakdown */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Vibe Dimensions
            </h2>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
              Verified Ratings
            </span>
          </div>

          <div className="space-y-4">
            {[
              { label: '🌟 Ambience & Aesthetics', val: vibeData.breakdown.ambience },
              { label: '🛎️ Service & Hospitality', val: vibeData.breakdown.service },
              { label: '🧼 Cleanliness & Hygiene', val: vibeData.breakdown.cleanliness },
              { label: '💎 Value for Money', val: vibeData.breakdown.value },
              { label: '🎵 Soundscape & Quietness', val: vibeData.breakdown.musicNoise }
            ].map((dim, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>{dim.label}</span>
                  <span className="font-bold text-slate-900 dark:text-white">{dim.val} / 5.0</span>
                </div>
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${getDimensionColor(dim.val)}`}
                    style={{ width: `${(dim.val / 5) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Aggregated from {vibeData.totalReviews} {vibeData.totalReviews === 1 ? 'review' : 'reviews'}</span>
            <span className="text-teal-600 font-semibold cursor-pointer hover:underline">Download Report</span>
          </div>
        </div>

        {/* Right 2 cols: Vibe Cloud & Interactive Filters */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  Popular Vibe Cloud
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select a vibe to filter guest reviews and uncover guest sentiment trends.
                </p>
              </div>
              {selectedTag !== 'ALL' && (
                <button
                  onClick={() => setSelectedTag('ALL')}
                  className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-semibold"
                >
                  Clear Vibe Filter
                </button>
              )}
            </div>

            {/* Vibe Badges Grid */}
            <div className="flex flex-wrap gap-2.5 mt-3">
              <button
                onClick={() => setSelectedTag('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  selectedTag === 'ALL'
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950 dark:border-white shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                }`}
              >
                All Vibes ({vibeData.totalReviews})
              </button>
              {vibeData.popularVibeTags.map((v, i) => {
                const isActive = selectedTag === v.tag;
                return (
                  <button
                    key={i}
                    onClick={() => setSelectedTag(isActive ? 'ALL' : v.tag)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      isActive
                        ? 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/20'
                        : 'bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400 hover:text-teal-700 dark:hover:text-teal-300'
                    }`}
                  >
                    <span>{v.tag}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isActive ? 'bg-teal-700 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {v.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick stats bottom row */}
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-3 text-center">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
              <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{positiveReviews.length}</div>
              <div className="text-[11px] text-slate-500">Positive Vibe</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
              <div className="text-lg font-bold text-rose-600 dark:text-rose-400">{negativeReviews.length}</div>
              <div className="text-[11px] text-slate-500">Negative Vibe</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
              <div className="text-lg font-bold text-slate-900 dark:text-white">{verifiedCount}</div>
              <div className="text-[11px] text-slate-500">Verified Guests</div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews List & Control Bar */}
      {/* Separate Positive Vibe vs Negative Vibe Split */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => setSentimentFilter(sentimentFilter === 'POSITIVE' ? 'ALL' : 'POSITIVE')}
          className={`text-left rounded-2xl p-4 border-2 transition-all flex items-center justify-between ${
            sentimentFilter === 'POSITIVE'
              ? 'bg-emerald-50 border-emerald-500 shadow-sm'
              : 'bg-white border-slate-200 hover:border-emerald-300'
          }`}
        >
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
              Positive Vibe (4–5 ★)
            </span>
            <div className="text-2xl font-black text-slate-900 mt-0.5">
              {positiveReviews.length} <span className="text-xs font-semibold text-slate-500">happy guests</span>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
            {vibeData.reviews.length > 0 ? Math.round((positiveReviews.length / vibeData.reviews.length) * 100) : 0}% Positive
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSentimentFilter(sentimentFilter === 'NEGATIVE' ? 'ALL' : 'NEGATIVE')}
          className={`text-left rounded-2xl p-4 border-2 transition-all flex items-center justify-between ${
            sentimentFilter === 'NEGATIVE'
              ? 'bg-rose-50 border-rose-500 shadow-sm'
              : 'bg-white border-slate-200 hover:border-rose-300'
          }`}
        >
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
              Negative Vibe (1–3 ★) — Separate Attention
            </span>
            <div className="text-2xl font-black text-slate-900 mt-0.5">
              {negativeReviews.length} <span className="text-xs font-semibold text-slate-500">needs owner action</span>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-bold">
            {negativeReviews.filter((r) => !r.reply).length} Unreplied
          </span>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {/* Controls Toolbar */}
        <div className="p-4 md:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Sentiment Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            {[
              { id: 'ALL', label: `All Vibe (${vibeData.reviews.length})` },
              { id: 'POSITIVE', label: `⭐ Positive Vibe (${positiveReviews.length})` },
              { id: 'NEGATIVE', label: `⚠️ Negative Vibe (${negativeReviews.length})` },
              { id: 'PHOTOS', label: '📷 With Photos' },
              { id: 'PENDING_REPLY', label: '💬 Awaiting Reply' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSentimentFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  sentimentFilter === tab.id
                    ? tab.id === 'NEGATIVE'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reviews, guests, or tags..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        {/* Reviews Feed */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredReviews.length === 0 ? (
            <div className="p-12 text-center">
              <MessageSquare className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">No reviews found</h3>
              <p className="text-xs text-slate-400 mt-1">Try resetting filters or searching with a different term.</p>
            </div>
          ) : (
            filteredReviews.map((rev) => (
              <div key={rev.id} className="p-5 md:p-6 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-all">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  {/* Guest Info */}
                  <div className="flex items-start gap-3">
                    <img
                      src={rev.guestAvatar}
                      alt={rev.guestName}
                      className="h-11 w-11 rounded-full object-cover border-2 border-white dark:border-slate-800 shadow-sm"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">{rev.guestName}</span>
                        {rev.verified && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            <ShieldCheck className="h-3 w-3" />
                            Verified Stay
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {rev.stayDetails} • <span className="text-slate-400">{rev.date}</span>
                      </div>
                    </div>
                  </div>

                  {/* Rating Badge */}
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2.5 py-1 rounded-lg">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span className="text-sm font-black text-amber-800 dark:text-amber-300">{rev.rating}.0</span>
                    </div>
                  </div>
                </div>

                {/* Vibe Tags for this review */}
                {rev.vibeTags && rev.vibeTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {rev.vibeTags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Review Body */}
                <p className="mt-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                  {rev.comment}
                </p>

                {/* Photos if any */}
                {rev.photos && rev.photos.length > 0 && (
                  <div className="flex items-center gap-3 mt-3 overflow-x-auto pb-1">
                    {rev.photos.map((photo, pIdx) => (
                      <img
                        key={pIdx}
                        src={photo}
                        alt="Guest photo"
                        className="h-20 w-28 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shadow-sm hover:scale-105 transition-all cursor-pointer"
                      />
                    ))}
                  </div>
                )}

                {/* Management Reply */}
                {rev.reply ? (
                  <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 border-l-4 border-teal-500 border-t border-r border-b border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                      <span className="font-bold text-teal-700 dark:text-teal-400 flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {rev.repliedBy || 'Response from Management'}
                      </span>
                      <span>{rev.repliedAt}</span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {rev.reply}
                    </p>
                    <div className="mt-2 flex justify-end">
                      <button
                        onClick={() => handleOpenReplyModal(rev)}
                        className="text-[11px] text-teal-600 dark:text-teal-400 hover:underline font-semibold"
                      >
                        Edit Reply
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex items-center justify-between pt-2">
                    <span className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Awaiting management reply
                    </span>
                    <button
                      onClick={() => handleOpenReplyModal(rev)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 transition-all"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Reply as Owner
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Reply Modal */}
      {replyModalOpen && activeReviewForReply && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Reply to {activeReviewForReply.guestName}
                </h3>
                <p className="text-xs text-slate-500">
                  Stay: {activeReviewForReply.stayDetails} • Rating: {activeReviewForReply.rating}★
                </p>
              </div>
              <button
                onClick={() => setReplyModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Original Review Snippet */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs text-slate-600 dark:text-slate-300 italic border border-slate-200 dark:border-slate-700">
                "{activeReviewForReply.comment}"
              </div>

              {/* AI Quick Response Chips */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-teal-500" />
                  AI Suggested Smart Responses
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleApplyAiReply('APPRECIATION')}
                    className="text-xs px-2.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 transition-all font-medium"
                  >
                    ✨ Appreciative & Gracious
                  </button>
                  <button
                    onClick={() => handleApplyAiReply('INVITATION')}
                    className="text-xs px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition-all font-medium"
                  >
                    🎁 Return Perk Offer
                  </button>
                  <button
                    onClick={() => handleApplyAiReply('RESOLUTION')}
                    className="text-xs px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition-all font-medium"
                  >
                    🛠️ Apology & Resolution
                  </button>
                </div>
              </div>

              {/* Text Area */}
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Your Response (Publicly visible to all guests)
                </label>
                <textarea
                  rows={5}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your official management response..."
                  className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 leading-relaxed"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                onClick={() => setReplyModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleSendReply}
                disabled={replying || !replyText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-all disabled:opacity-50 shadow-md shadow-teal-600/20"
              >
                <Send className="h-3.5 w-3.5" />
                {replying ? 'Publishing...' : 'Publish Official Reply'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log Review Modal */}
      {newReviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Log Verified Guest Vibe</h3>
                <p className="text-xs text-slate-500">Record a walk-in, front-desk, or direct feedback card.</p>
              </div>
              <button
                onClick={() => setNewReviewModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Guest Name
                </label>
                <input
                  type="text"
                  value={newReview.guestName}
                  onChange={(e) => setNewReview({ ...newReview, guestName: e.target.value })}
                  placeholder="e.g. Priyabrata Mohapatra"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Overall Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setNewReview({ ...newReview, rating: s })}
                      className="p-1.5 focus:outline-none"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          s <= newReview.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-sm font-bold text-slate-900 dark:text-white ml-2">
                    {newReview.rating}.0 Stars
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Room & Stay Info
                </label>
                <input
                  type="text"
                  value={newReview.stayDetails}
                  onChange={(e) => setNewReview({ ...newReview, stayDetails: e.target.value })}
                  placeholder="e.g. Royal Sea Facing Suite #304 • 2 Nights"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Guest Comments
                </label>
                <textarea
                  rows={3}
                  value={newReview.comment}
                  onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                  placeholder="What did the guest say about the ambience, staff, food, and stay?"
                  className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                onClick={() => setNewReviewModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleAddReview}
                disabled={!newReview.guestName || !newReview.comment}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-all disabled:opacity-50 shadow-md shadow-teal-600/20"
              >
                Save Review
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Code / Share Modal */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-center p-6">
            <div className="flex justify-end">
              <button
                onClick={() => setQrModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mx-auto h-16 w-16 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-600 dark:text-teal-400 mb-4">
              <QrCode className="h-8 w-8" />
            </div>

            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Guest Vibe Check-In QR</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Print this QR code for guest rooms, reception desk, and dining tables to collect instant 5-star vibe ratings.
            </p>

            {/* QR Mock graphic */}
            <div className="mt-5 mx-auto p-4 bg-white border border-slate-200 rounded-2xl shadow-inner w-48 h-48 flex flex-col items-center justify-center">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(vibeShareUrl)}`}
                alt="Vibe QR Code"
                className="h-36 w-36"
              />
            </div>

            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                onClick={copyVibeLink}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedLink ? 'Copied!' : 'Copy Review Link'}
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-all shadow-md shadow-teal-600/20"
              >
                Print Standee
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

