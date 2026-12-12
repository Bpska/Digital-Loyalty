import React, { useState, useEffect } from 'react';
import { ImageOff, RefreshCw } from 'lucide-react';

/**
 * Renders hotel property, category, or room media with explicit error feedback
 * and an inline Retry control (ST-11).
 */
export default function HotelMediaImage({ src, alt = 'Room photo', className = '', compact = false }) {
  const [failed, setFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const effectiveSrc = (() => {
    if (!src) return '';
    if (!retryCount) return src;
    const sep = src.includes('?') ? '&' : '?';
    return `${src}${sep}_retry=${retryCount}`;
  })();

  if (!effectiveSrc || failed) {
    return (
      <div
        role="img"
        aria-label={`${alt} unavailable`}
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-600 text-center px-2 py-3 ${className}`}
      >
        <ImageOff className={compact ? 'w-4 h-4 text-rose-500 mb-1' : 'w-5 h-5 text-rose-500 mb-1.5'} />
        <span className="text-[11px] font-semibold text-slate-700 leading-tight">
          Photo failed to load
        </span>
        {effectiveSrc && (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setFailed(false);
              setRetryCount((count) => count + 1);
            }}
            className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-300 hover:bg-slate-50 text-[11px] font-bold text-slate-800 shadow-2xs"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <img
      src={effectiveSrc}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
