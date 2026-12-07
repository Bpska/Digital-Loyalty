import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, Gift } from 'lucide-react';

export default function ReviewsPage() {
  const navigate = useNavigate();

  return (
    <div className="owner-page-container p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20">
              Guest Sentiment & Reputation
            </span>
          </div>
          <h1 className="text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">
            Guest Feedback & Reviews
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor guest reviews and reward happy patrons with vouchers.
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
        {['Average Rating', 'Total Reviews', 'Awaiting Reply', 'Vouchers Sent'].map((label) => (
          <div key={label} className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-1">
            <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">{label}</span>
            <div className="mt-1 text-3xl font-extrabold text-slate-400 font-mono">N/A</div>
            <span className="text-[10px] text-slate-400">Not available yet</span>
          </div>
        ))}
      </div>

      {/* Not available state */}
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white dark:bg-slate-900 p-12 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <Star className="h-6 w-6" />
        </div>
        <h2 className="text-base font-bold text-slate-800 dark:text-white">Reviews are not available yet</h2>
        <p className="mx-auto max-w-md text-xs text-slate-500">
          There is no backend service for collecting reviews, replying to them or sending review vouchers yet, so nothing is shown
          here instead of made-up feedback.
        </p>
      </div>
    </div>
  );
}
