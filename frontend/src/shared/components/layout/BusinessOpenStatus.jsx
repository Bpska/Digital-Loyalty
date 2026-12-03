import React, { useEffect, useState } from 'react';
import { apiClient } from '@/shared/api/client';

export default function BusinessOpenStatus({ businessId }) {
  const [isOpen, setIsOpen] = useState(null);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    apiClient.get('/tenancy/current').then(({ data }) => {
      if (!active) return;
      if (data.id !== businessId || typeof data.isOpen !== 'boolean') {
        throw new Error('Business status unavailable');
      }
      setIsOpen(data.isOpen);
    }).catch(() => {
      if (active) setError('Could not load business status.');
    }).finally(() => {
      if (active) setPending(false);
    });
    return () => { active = false; };
  }, [businessId, loadAttempt]);

  async function updateStatus() {
    setPending(true);
    setError('');
    if (isOpen === null) {
      setLoadAttempt((attempt) => attempt + 1);
      return;
    }

    try {
      const { data } = await apiClient.patch('/tenancy/current/open-status', {
        businessId,
        isOpen: !isOpen,
      });
      setIsOpen(data.isOpen);
    } catch {
      setError('Could not save business status. Try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-label="Business status" className="shrink-0 border-b border-emerald-900/15 bg-emerald-50 px-4 py-2.5 text-emerald-950 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="text-sm font-semibold">Business status</span>
          {isOpen !== null && (
            <span role="status" className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${isOpen ? 'bg-emerald-200 text-emerald-900' : 'bg-red-100 text-red-800'}`}>
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
              {isOpen ? 'Open' : 'Closed'}
            </span>
          )}
          {error && <span role="alert" className="text-xs text-red-800">{error}</span>}
        </div>
        <button type="button" disabled={pending} onClick={updateStatus} className="rounded-lg bg-emerald-900 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900 disabled:opacity-60">
          {pending ? (isOpen === null ? 'Loading…' : 'Saving…') : isOpen === null ? 'Retry' : isOpen ? 'Mark closed' : 'Mark open'}
        </button>
      </div>
    </section>
  );
}
