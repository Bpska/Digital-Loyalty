import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { API_BASE_URL } from '../../lib/api';

export const resolveMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('/uploads/')) {
    const origin = API_BASE_URL.startsWith('http')
      ? API_BASE_URL.replace(/\/api\/v1\/?$/, '')
      : 'http://127.0.0.1:4001';
    return `${origin}${url}`;
  }
  return url;
};

export function SwitchPreviewCard({ item }) {
  if (!item) return null;
  const img = resolveMediaUrl(item.thumbUrl);

  return (
    <div className="rounded-xl border border-heylane-border bg-slate-50 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-800">
          <Sparkles className="w-3 h-3" />
          Shopper Carousel Preview
        </span>
        <span className="text-[11px] font-mono text-slate-500">
          ₹{Number(item.price || 0).toFixed(0)} / {item.unit || 'unit'}
        </span>
      </div>

      <div className="rounded-lg bg-white border border-slate-200 p-4 space-y-4">
        <div className="text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-teal-700">
            SWITCH STORY
          </div>
          <div className="text-base font-bold text-slate-900 mt-0.5">
            {item.headline || 'TO A BETTER ALTERNATIVE'}
          </div>
        </div>

        <div className="flex items-center justify-center gap-4">
          <div className="w-20 h-20 rounded-xl bg-slate-200 border border-slate-300 flex flex-col items-center justify-center text-slate-500">
            <span className="text-[10px] font-bold uppercase">Before</span>
            <span className="text-[9px] text-slate-400">Regular</span>
          </div>

          <div className="w-8 h-8 rounded-full bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
            <ArrowRight className="w-4 h-4" />
          </div>

          {img ? (
            <img
              src={img}
              alt={item.name}
              className="w-20 h-20 rounded-xl object-cover border-2 border-teal-500/40"
            />
          ) : (
            <div className="w-20 h-20 rounded-xl bg-teal-50 border-2 border-teal-500/30 flex items-center justify-center text-xs font-bold text-teal-800 text-center px-1">
              {item.name}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-slate-100 border border-slate-200 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-2">
              What it has today
            </div>
            <ul className="space-y-1">
              {(item.cons || []).map((c, idx) => (
                <li key={idx} className="text-xs text-slate-700 flex items-start gap-1.5">
                  <span className="text-rose-500 font-bold">✕</span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 mb-2">
              Why switch
            </div>
            <ul className="space-y-1">
              {(item.pros || []).map((p, idx) => (
                <li key={idx} className="text-xs text-emerald-950 flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {Array.isArray(item.alternatives) && item.alternatives.length > 0 && (
        <div>
          <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">
            Alternative Dock ({item.alternatives.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {item.alternatives.map((alt) => {
              const altImg = resolveMediaUrl(alt.thumbUrl);
              return (
                <div
                  key={alt.id}
                  className="inline-flex items-center gap-2 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs"
                >
                  {altImg ? (
                    <img src={altImg} alt={alt.name} className="w-6 h-6 rounded object-cover" />
                  ) : (
                    <span className="w-6 h-6 rounded bg-slate-100 inline-block" />
                  )}
                  <span className="font-semibold text-slate-800">{alt.name}</span>
                  <span className="text-slate-500 font-mono">₹{Number(alt.price || 0).toFixed(0)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
