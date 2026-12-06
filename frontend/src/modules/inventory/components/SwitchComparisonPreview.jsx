import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

export const resolveSwitchImg = (url) => {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('/uploads/')) {
    const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:4001/api/v1';
    const origin = apiBase.replace(/\/api\/v1\/?$/, '');
    return `${origin}${url}`;
  }
  return url;
};

/**
 * Live shopper comparison preview matching the Flutter consumer SwitchCompareCard.
 * Uses existing PWA Tailwind design tokens.
 */
export default function SwitchComparisonPreview({
  productName = 'Your Product',
  productImage = '',
  headline = '',
  cons = [],
  pros = [],
}) {
  const cleanCons = (Array.isArray(cons) ? cons : []).filter((c) => String(c || '').trim());
  const cleanPros = (Array.isArray(pros) ? pros : []).filter((p) => String(p || '').trim());
  const resolvedImg = resolveSwitchImg(productImage);

  return (
    <div className="rounded-2xl border border-[#E2D5C3] bg-[#F7F1E7] p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700/10 border border-emerald-700/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
          <Sparkles className="w-3 h-3" />
          Shopper Live Preview
        </span>
        <span className="text-[10px] font-semibold text-[#7E6D62]">Slide 1 on Product Carousel</span>
      </div>

      {/* Visual Before -> Arrow -> Real Product Card */}
      <div className="rounded-xl bg-white border border-[#E8DAC8] p-3.5 space-y-3.5">
        <div className="text-center">
          <div className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-700">
            SWITCH STORY
          </div>
          <div className="text-sm font-black text-[#231812] tracking-tight mt-0.5">
            {headline?.trim() || 'TO A BETTER ALTERNATIVE'}
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          {/* Generic Before Swatch */}
          <div className="flex flex-col items-center gap-1 w-24">
            <div className="w-16 h-16 rounded-xl bg-slate-200 border border-slate-300 flex flex-col items-center justify-center text-slate-500">
              <span className="text-[10px] font-extrabold uppercase tracking-wide">Before</span>
              <span className="text-[9px] text-slate-400">Regular</span>
            </div>
          </div>

          <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
            <ArrowRight className="w-4 h-4" />
          </div>

          {/* Product Real Photo */}
          <div className="flex flex-col items-center gap-1 w-24">
            {resolvedImg ? (
              <img
                src={resolvedImg}
                alt={productName}
                className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-600/40 shadow-xs"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-[#F6EDE2] border-2 border-emerald-600/30 flex items-center justify-center text-xs font-bold text-[#8D4B20] text-center px-1">
                {productName?.slice(0, 10) || 'Product'}
              </div>
            )}
          </div>
        </div>

        {/* Two Columns: Cons vs Pros */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="rounded-xl bg-slate-100/90 border border-slate-200 p-2.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
              What it has today
            </div>
            {cleanCons.length === 0 ? (
              <div className="text-[11px] text-slate-400 italic">Add 2–5 points...</div>
            ) : (
              <ul className="space-y-1">
                {cleanCons.map((c, idx) => (
                  <li key={idx} className="text-[11px] text-slate-700 flex items-start gap-1.5 leading-snug">
                    <span className="text-rose-500 font-bold">✕</span>
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl bg-emerald-50/90 border border-emerald-200 p-2.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 mb-1.5">
              Why switch
            </div>
            {cleanPros.length === 0 ? (
              <div className="text-[11px] text-emerald-700/60 italic">Add 2–5 benefits...</div>
            ) : (
              <ul className="space-y-1">
                {cleanPros.map((p, idx) => (
                  <li key={idx} className="text-[11px] text-emerald-950 flex items-start gap-1.5 leading-snug">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
