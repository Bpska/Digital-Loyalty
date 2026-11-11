// frontend/src/core/errors/ErrorFallback.jsx
import React, { useState } from 'react';
import { AlertTriangle, RefreshCw, Home, Copy, Check } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';

/**
 * Enterprise Fallback UI rendered when an ErrorBoundary catches an unhandled exception.
 * Includes support reference ID copying for seamless customer support.
 */
export function ErrorFallback({ error, resetErrorBoundary, isRoot = false }) {
  const [copied, setCopied] = useState(false);
  const supportRef = error?.supportRef || `HL-ERR-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

  const copyRef = () => {
    navigator.clipboard?.writeText?.(supportRef);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center p-6 text-center ${
        isRoot
          ? 'min-h-screen bg-slate-950 text-slate-100'
          : 'min-h-[320px] bg-slate-900/40 border border-red-500/20 rounded-2xl my-4 text-slate-200'
      }`}
    >
      <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-3 text-red-400">
        <AlertTriangle className="w-6 h-6" />
      </div>

      <h2 className="text-base sm:text-lg font-bold tracking-tight text-white mb-1">
        Unable to load this section
      </h2>

      <p className="text-xs sm:text-sm text-slate-400 max-w-md mb-4 leading-relaxed">
        {error?.message || 'A transient error occurred while rendering this component. Your data is safe.'}
      </p>

      {/* Support Reference Tag */}
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 mb-5 text-xs text-slate-300 font-mono">
        <span>Ref: {supportRef}</span>
        <button
          onClick={copyRef}
          className="text-slate-400 hover:text-white transition-colors"
          title="Copy Support Reference"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>

      <div className="flex items-center gap-3">
        {resetErrorBoundary && (
          <Button
            onClick={resetErrorBoundary}
            variant="outline"
            size="sm"
            className="gap-2 border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </Button>
        )}

        {isRoot && (
          <Button
            onClick={() => (window.location.href = '/')}
            size="sm"
            className="gap-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold"
          >
            <Home className="w-3.5 h-3.5" /> Dashboard Home
          </Button>
        )}
      </div>
    </div>
  );
}
export default ErrorFallback;
