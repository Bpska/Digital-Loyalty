import React, { useState, useEffect } from 'react';
import {
  Star,
  MessageSquare,
  Flag,
  CheckCircle2,
  Filter,
  Sparkles,
  Send,
  AlertTriangle,
  ThumbsUp,
  X
} from 'lucide-react';
import HotelNavHeader from '../components/HotelNavHeader';
import { hotelApi } from '../api/hotelApi';

export default function HotelReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterRating, setFilterRating] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL'); // ALL, PENDING_REPLY, REPLIED
  const [replyModal, setReplyModal] = useState(null); // { id, guestName }
  const [reportModal, setReportModal] = useState(null); // { id, guestName }
  const [replyText, setReplyText] = useState('');
  const [reportReason, setReportReason] = useState('Inappropriate or defamatory language');
  const [toast, setToast] = useState('');

  useEffect(() => {
    async function loadReviews() {
      setLoading(true);
      try {
        const res = await hotelApi.getReviews();
        setReviews(Array.isArray(res) ? res : []);
      } catch (e) {
        setError(e?.message || 'Could not load reviews');
      } finally {
        setLoading(false);
      }
    }
    loadReviews();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handlePostReply = async () => {
    if (!replyText.trim() || !replyModal) return;
    try {
      await hotelApi.replyReview(replyModal.id, replyText.trim());
      const updated = await hotelApi.getReviews();
      setReviews(Array.isArray(updated) ? updated : []);
      showToast('Public reply published.');
      setReplyModal(null);
      setReplyText('');
    } catch (e) {
      setError(e?.message || 'Could not publish reply');
    }
  };

  const handleReportReview = async () => {
    if (!reportModal) return;
    try {
      await hotelApi.reportReview(reportModal.id, reportReason);
      const updated = await hotelApi.getReviews();
      setReviews(Array.isArray(updated) ? updated : []);
      showToast('Review reported.');
      setReportModal(null);
    } catch (e) {
      setError(e?.message || 'Could not report review');
    }
  };

  // Sub-ratings averages
  const overallAvg = reviews.length > 0
    ? (reviews.reduce((acc, r) => acc + Number(r.overallRating || 0), 0) / reviews.length).toFixed(1)
    : '—';

  const average = (key) => {
    const scores = reviews.map((review) => Number(review[key])).filter((score) => Number.isFinite(score) && score > 0);
    return scores.length ? (scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1) : '—';
  };
  const cleanlinessAvg = average('cleanlinessRating');
  const comfortAvg = average('comfortRating');
  const staffAvg = average('staffRating');
  const locationAvg = average('locationRating');
  const valueAvg = average('valueRating');

  const filteredReviews = reviews.filter(r => {
    if (filterRating !== 'ALL' && Math.floor(Number(r.overallRating)) !== Number(filterRating)) return false;
    if (filterStatus === 'PENDING_REPLY' && r.reply) return false;
    if (filterStatus === 'REPLIED' && !r.reply) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <HotelNavHeader />

      <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-700">
                Module 15: Reputation Management
              </span>
              <span className="text-xs font-semibold text-slate-400">• Verified App Guest Feedback</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">Guest Reviews & Public Replies</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Monitor Cleanliness, Comfort, Staff, Location, Value sub-ratings, reply publicly, and dispute fake reviews.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 px-4 py-2.5 rounded-2xl">
            <div className="flex items-center gap-1 text-amber-500">
              <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 leading-none">{overallAvg} <span className="text-xs text-slate-400 font-normal">/ 5.0</span></div>
              <p className="text-[10px] font-bold text-amber-800 uppercase mt-0.5">Exceptional Reputation</p>
            </div>
          </div>
        </div>

        {error && <div role="alert" className="p-3 bg-rose-50 text-rose-800 rounded-xl">{error}</div>}
        {toast && (
          <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}

        {/* 5 Hospitality Sub-Ratings Matrix */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Cleanliness', score: cleanlinessAvg, note: 'Housekeeping score' },
            { label: 'Comfort & Sleep', score: comfortAvg, note: 'Mattress & AC quality' },
            { label: 'Staff Warmth', score: staffAvg, note: 'Check-in & hospitality' },
            { label: 'Beach Location', score: locationAvg, note: 'Proximity & safety' },
            { label: 'Value for Money', score: valueAvg, note: 'Tariff vs amenities' },
          ].map((cat, i) => (
            <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm text-center">
              <span className="text-xs font-bold text-slate-600 block">{cat.label}</span>
              <div className="text-xl font-black text-teal-800 mt-1">{cat.score}</div>
              <span className="text-[10px] text-slate-400 block mt-0.5">{cat.note}</span>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="text-slate-500">Filter:</span>
            {['ALL', '5', '4', '3'].map((r) => (
              <button
                key={r}
                onClick={() => setFilterRating(r)}
                className={`px-3 py-1.5 rounded-xl transition-colors ${
                  filterRating === r ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                {r === 'ALL' ? 'All Ratings' : `${r} ★`}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs font-bold">
            {['ALL', 'PENDING_REPLY', 'REPLIED'].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 rounded-xl transition-colors ${
                  filterStatus === st ? 'bg-teal-700 text-white' : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                {st === 'ALL' ? 'All Status' : st === 'PENDING_REPLY' ? 'Pending Reply' : 'Replied'}
              </button>
            ))}
          </div>
        </div>

        {/* Reviews List */}
        <div className="space-y-4">
          {filteredReviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm text-slate-900">{rev.guestName}</span>
                    <span className="text-[10px] font-bold text-slate-400">• {rev.roomType || 'Room type unavailable'}</span>
                    <span className="text-[10px] text-slate-400">• {rev.createdAt}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3.5 h-3.5 ${
                          star <= Math.round(Number(rev.overallRating))
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-200'
                        }`}
                      />
                    ))}
                    <span className="font-bold text-xs text-slate-800 ml-1.5">{rev.overallRating}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setReportModal({ id: rev.id, guestName: rev.guestName })}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg text-xs font-semibold flex items-center gap-1"
                    title="Report fake or abusive review"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Report</span>
                  </button>
                  {!rev.reply && (
                    <button
                      onClick={() => setReplyModal({ id: rev.id, guestName: rev.guestName })}
                      className="px-3.5 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Reply Publicly</span>
                    </button>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50/60 p-3.5 rounded-2xl border border-slate-100">
                "{rev.comment}"
              </p>

              {/* Public Reply Bubble */}
              {rev.reply && (
                <div className="ml-4 p-3.5 bg-teal-50/70 border border-teal-200 rounded-2xl text-xs space-y-1">
                  <div className="flex items-center justify-between text-teal-900 font-bold">
                    <span>🏨 Hotel Management Response</span>
                    <span className="text-[10px] text-teal-600">{rev.repliedAt || 'Recently'}</span>
                  </div>
                  <p className="text-teal-800">{rev.reply}</p>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Modal: Public Reply */}
        {replyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl animate-in zoom-in-95">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm text-slate-900">
                  Public Reply to {replyModal.guestName}
                </h3>
                <button onClick={() => setReplyModal(null)} className="p-1 rounded-lg hover:bg-slate-100">
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>

              <p className="text-xs text-slate-500">
                Your reply is published directly on the User Booking App reviews section.
              </p>

              <textarea
                rows={4}
                placeholder="Thank the guest for their visit and address any constructive feedback..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full text-xs p-3 rounded-2xl border border-slate-200 focus:outline-teal-600"
              />

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setReplyModal(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePostReply}
                  className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold shadow"
                >
                  Publish Reply
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Report Review */}
        {reportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl animate-in zoom-in-95">
              <div className="flex justify-between items-center text-rose-800">
                <h3 className="font-bold text-sm">Dispute / Report Review</h3>
                <button onClick={() => setReportModal(null)} className="p-1 rounded-lg hover:bg-slate-100">
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>

              <p className="text-xs text-slate-600">
                Submit this review for moderation review by the OTA compliance team.
              </p>

              <div className="text-xs space-y-2">
                <label className="font-bold text-slate-700 block">Reason for Dispute</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="Fake review / guest never stayed">Fake review / guest never stayed (No-Show)</option>
                  <option value="Inappropriate or defamatory language">Inappropriate or defamatory language</option>
                  <option value="Extortion attempt for tariff discount">Extortion attempt for tariff discount</option>
                  <option value="Conflict of interest or competitor attack">Conflict of interest / competitor</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setReportModal(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReportReview}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow"
                >
                  Submit Dispute
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

