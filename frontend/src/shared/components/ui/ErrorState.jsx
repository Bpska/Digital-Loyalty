import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/apiError';
import { Button } from './button';

/**
 * Accessible error state component with built-in retry feedback.
 */
export function ErrorState({
  error,
  title = 'Unable to load data',
  message,
  onRetry,
  retrying = false,
  className = '',
}) {
  const displayMessage = message || (error ? safeErrorMessage(error) : 'Please check your connection and try again.');

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`flex flex-col items-center justify-center rounded-xl border border-danger/25 bg-destructive-container/40 px-6 py-8 text-center ${className}`}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-danger/10 text-danger">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-text-primary">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-text-secondary">{displayMessage}</p>
      {typeof onRetry === 'function' && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={retrying}
          loadingText="Retrying..."
          onClick={onRetry}
          className="mt-4 gap-2"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      )}
    </div>
  );
}

export default ErrorState;
