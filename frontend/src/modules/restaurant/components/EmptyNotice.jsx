import React from 'react';
import { Link } from 'react-router-dom';

/** Honest empty / error / unavailable panel with an optional link. */
export default function EmptyNotice({ title, message, to, linkLabel, tone = 'dark' }) {
  const box =
    tone === 'dark'
      ? 'border-slate-700 bg-slate-900/60 text-slate-300'
      : 'border-slate-200 bg-white text-slate-600';
  return (
    <div className={`p-8 text-center border border-dashed rounded-2xl ${box}`}>
      <h3 className="text-sm font-bold">{title}</h3>
      {message && <p className="text-xs opacity-80 mt-1 max-w-md mx-auto">{message}</p>}
      {to && (
        <Link to={to} className="inline-block mt-3 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
