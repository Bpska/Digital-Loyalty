import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';

/**
 * Standard Fallback UI rendered when an ErrorBoundary catches an unhandled exception.
 */
export function ErrorFallback({ error, resetErrorBoundary, isRoot = false }) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center p-6 text-center ${
        isRoot
          ? 'min-h-screen bg-slate-950 text-slate-100'
          : 'min-h-[350px] bg-slate-900/50 border border-red-500/20 rounded-2xl my-4 text-slate-200'
      }`}
    >
      <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4 text-red-400">
        <AlertTriangle className="w-7 h-7" />
      </div>

      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white mb-1.5">
        Something went wrong
      </h2>

      <p className="text-xs sm:text-sm text-slate-400 max-w-md mb-6 leading-relaxed">
        {error?.message || 'An unexpected rendering error occurred while loading this view.'}
      </p>

      <div className="flex items-center gap-3">
        {resetErrorBoundary && (
          <Button
            onClick={resetErrorBoundary}
            variant="outline"
            size="sm"
            className="gap-2 border-slate-700 hover:bg-slate-800 text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Try Again
          </Button>
        )}

        {isRoot && (
          <Button
            onClick={() => (window.location.href = '/')}
            size="sm"
            className="gap-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold"
          >
            <Home className="w-3.5 h-3.5" /> Back to Home
          </Button>
        )}
      </div>
    </div>
  );
}

export default ErrorFallback;
