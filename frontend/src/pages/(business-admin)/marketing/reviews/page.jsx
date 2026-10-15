import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/store/mockSessionStore';
import {
  Star,
  ThumbsUp,
  MessageSquare,
  Gift,
  Search,
  Filter,
  CheckCircle2,
  TrendingUp,
  QrCode,
  Globe,
  Award,
  Sparkles,
  ArrowRight,
  Send,
  X
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';

const REVIEWS_DATA = [
  {
    id: 'REV-01',
    author: 'Rahul Patnaik',
    channel: 'Table QR (T-04)',
    rating: 5,
    date: 'Today • 14:10',
    comment: 'The Dal Makhani Dum Pukht and Paneer Tikka were exceptional! Kulhad Chai had rich cardamom aroma. Server Rajesh was very prompt.',
    tags: ['Food Quality', 'Server Speed', 'Ambience'],
    voucherSent: false
  },
  {
    id: 'REV-02',
    author: 'Ananya Sengupta',
    channel: 'Google My Business',
    rating: 5,
    date: 'Yesterday',
    comment: 'Best dining experience in Puri! Loved the authentic Odia and North Indian delicacies. Fast billing with ScanLoyal points was seamless.',
    tags: ['Food Quality', 'Loyalty Rewards'],
    voucherSent: true
  },
  {
    id: 'REV-03',
    author: 'Vikram Sethi',
    channel: 'Table QR (T-09)',
    rating: 4,
    date: 'Yesterday',
    comment: 'Great Butter Naan and Biryani. The order took about 18 minutes to arrive during peak rush, but food quality made up for it.',
    tags: ['Food Quality'],
    voucherSent: false
  },
  {
    id: 'REV-04',
    author: 'Dr. Smita Dash',
    channel: 'Table QR (T-02)',
    rating: 5,
    date: '2 days ago',
    comment: 'Clean hygienic dining hall. Pure veg dishes were prepared without onion-garlic on request. Very courteous team.',
    tags: ['Jain Preparation', 'Cleanliness'],
    voucherSent: false
  },
  {
    id: 'REV-05',
    author: 'Deepak Mohanty',
    channel: 'Google My Business',
    rating: 3,
    date: '3 days ago',
    comment: 'Food was delicious but AC on the ground floor was a bit cold. Would appreciate warmer kulhad tea served first.',
    tags: ['Ambience'],
    voucherSent: false
  }
];

export default function FeedbackReviewsPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [reviews, setReviews] = useState(REVIEWS_DATA);
  const [filterRating, setFilterRating] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Voucher dispatch modal
  const [selectedReviewForVoucher, setSelectedReviewForVoucher] = useState(null);
  const [voucherAmount, setVoucherAmount] = useState('100');
  const [voucherSuccessToast, setVoucherSuccessToast] = useState('');

  const handleSendVoucher = () => {
    if (!selectedReviewForVoucher) return;
    setReviews((prev) =>
      prev.map((r) =>
        r.id === selectedReviewForVoucher.id ? { ...r, voucherSent: true } : r
      )
    );
    setVoucherSuccessToast(`₹${voucherAmount} ScanLoyal voucher sent to ${selectedReviewForVoucher.author} via SMS!`);
    setSelectedReviewForVoucher(null);
    setTimeout(() => setVoucherSuccessToast(''), 4000);
  };

  const filteredReviews = reviews.filter((r) => {
    const matchRating = filterRating === 'ALL' || r.rating === Number(filterRating);
    const matchSearch =
      r.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.comment.toLowerCase().includes(searchQuery.toLowerCase());
    return matchRating && matchSearch;
  });

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {voucherSuccessToast && (
        <div className="p-3 bg-teal-500/10 border border-teal-500/30 rounded-xl text-xs text-teal-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{voucherSuccessToast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20">
              Guest Sentiment & Reputation
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-[11px] text-slate-400">ScanLoyal Dine Feedback Engine</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">
            Guest Feedback & Dining Reviews
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor real-time guest reviews from table QR codes, Google reviews, and reward happy patrons with vouchers.
          </p>
        </div>

        <button
          onClick={() => navigate('/loyalty/coupons')}
          className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
        >
          <Gift className="w-4 h-4" />
          <span>Review Rewards</span>
        </button>
      </div>

      {/* Sentiment Overview KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-1">
          <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">Average Rating</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">4.8</span>
            <div className="flex text-amber-400">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="w-3.5 h-3.5 fill-amber-400" />
              ))}
            </div>
          </div>
          <span className="text-[10px] text-slate-400">Based on 428 guest reviews</span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-1">
          <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">Positive Sentiment</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-emerald-500 font-mono">92%</span>
            <span className="text-xs text-emerald-400 font-semibold">+4% vs last month</span>
          </div>
          <span className="text-[10px] text-slate-400">394 ratings 4-star or above</span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-1">
          <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">Net Promoter Score (NPS)</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-teal-500 font-mono">+68</span>
            <span className="text-xs text-teal-400 font-semibold">World Class</span>
          </div>
          <span className="text-[10px] text-slate-400">Promoters outpace detractors</span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-1">
          <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">ScanLoyal Incentives</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-amber-500 font-mono">64</span>
            <span className="text-xs text-amber-400 font-semibold">Vouchers Claimed</span>
          </div>
          <span className="text-[10px] text-slate-400">₹8,400 in repeat revenue driven</span>
        </div>
      </div>

      {/* Review Filters & Feed */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Star filters */}
          <div className="flex items-center gap-1.5 text-xs overflow-x-auto pb-1">
            {[
              { id: 'ALL', label: 'All Reviews' },
              { id: '5', label: '5 Stars' },
              { id: '4', label: '4 Stars' },
              { id: '3', label: '3 Stars & Below' }
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterRating(f.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  filterRating === f.id
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Search bar */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reviews or dishes..."
              className="w-full h-9 pl-9 pr-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
            />
          </div>
        </div>

        {/* Reviews Feed List */}
        <div className="space-y-3 pt-2">
          {filteredReviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">{rev.author}</span>
                    <span className="px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-400">
                      {rev.channel}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <div className="flex text-amber-400">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                      ))}
                    </div>
                    <span className="text-[10px] text-slate-400">• {rev.date}</span>
                  </div>
                </div>

                {rev.voucherSent ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-[10px]">
                    <CheckCircle2 className="w-3 h-3" /> Voucher Dispatched
                  </span>
                ) : (
                  <button
                    onClick={() => setSelectedReviewForVoucher(rev)}
                    className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg text-[11px] flex items-center gap-1 transition-all"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>Send Reward Voucher</span>
                  </button>
                )}
              </div>

              <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-xs">
                "{rev.comment}"
              </p>

              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                {rev.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-400 text-[10px] font-semibold"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Voucher Modal */}
      {selectedReviewForVoucher && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Gift className="w-5 h-5 text-amber-500" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Dispatch ScanLoyal Voucher</h3>
              </div>
              <button
                onClick={() => setSelectedReviewForVoucher(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs space-y-2">
              <p className="text-slate-600 dark:text-slate-300">
                Reward <strong>{selectedReviewForVoucher.author}</strong> for their 5-star review with a discount voucher on their next visit.
              </p>

              <div>
                <label className="text-[11px] text-slate-500 font-semibold block mb-1">Voucher Value</label>
                <div className="grid grid-cols-3 gap-2">
                  {['50', '100', '200'].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => setVoucherAmount(amt)}
                      className={`py-2 rounded-lg text-xs font-bold font-mono transition-all ${
                        voucherAmount === amt
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      ₹{amt} OFF
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleSendVoucher}
              className="w-full py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow"
            >
              <Send className="w-4 h-4" />
              <span>Send SMS Voucher Code</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
