import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { apiClient } from '@/shared/api/client';
import { safeErrorMessage } from '@/core/api/httpClient';
import { createSecureId } from '@/shared/utils/secureId';

const ASK_EVERY = 30 * 86400000;

/**
 * One quiet row asking how a feature is working, about once a month. The comment box opens only
 * after a star is chosen. Answers go to HeyLane support.
 */
export default function OwnerFeedback({ feature }) {
  const key = `heylane_feedback_${feature}`;
  const [open, setOpen] = useState(() => Date.now() - Number(localStorage.getItem(key) || 0) > ASK_EVERY);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [state, setState] = useState({ busy: false, error: '', sent: false });

  const later = () => { localStorage.setItem(key, String(Date.now())); setOpen(false); };
  const send = async (event) => {
    event.preventDefault();
    setState({ busy: true, error: '', sent: false });
    try {
      await apiClient.post('/customer/support/feedback', { submissionId: createSecureId(), category: 'Product feedback', message: `[${feature}] ${rating}/5. ${comment.trim()}`.trim() });
      localStorage.setItem(key, String(Date.now()));
      setState({ busy: false, error: '', sent: true });
    } catch (error) {
      setState({ busy: false, error: safeErrorMessage(error, 'Could not send. Please try again.'), sent: false });
    }
  };

  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 px-1 text-xs font-bold text-slate-500 hover:text-slate-800"><Star aria-hidden="true" className="h-4 w-4 text-amber-500" />Rate {feature}</button>;
  }
  if (state.sent) {
    return <p role="status" className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">Thank you. We use this to improve {feature}.</p>;
  }
  return (
    <form onSubmit={send} aria-label={`Feedback on ${feature}`} className="rounded-2xl border border-slate-200 bg-white px-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <p className="text-[13px] font-bold text-slate-900">How is {feature} working?</p>
        <div className="flex items-center">
          <div role="radiogroup" aria-label="Rating out of 5" className="flex">
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={`${value} of 5`} onClick={() => setRating(value)} className="grid h-11 w-9 place-items-center">
                <Star aria-hidden="true" className={`h-6 w-6 ${value <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
              </button>
            ))}
          </div>
          {!rating && <button type="button" onClick={later} className="ml-2 min-h-11 px-1 text-xs font-bold text-slate-500 hover:text-slate-800">Not now</button>}
        </div>
      </div>
      {rating > 0 && (
        <div className="flex flex-wrap gap-2 pb-2">
          <input aria-label="What would make it better?" placeholder="What would help? (optional)" value={comment} maxLength={500} onChange={(event) => setComment(event.target.value)} className="h-11 min-w-0 flex-1 basis-52 rounded-xl border border-slate-300 px-3 text-sm" />
          <button type="submit" disabled={state.busy} className="min-h-11 rounded-xl bg-slate-900 px-5 text-sm font-bold text-white disabled:opacity-50">{state.busy ? 'Sending…' : 'Send'}</button>
        </div>
      )}
      {state.error && <p role="alert" className="pb-2 text-xs font-bold text-rose-700">{state.error}</p>}
    </form>
  );
}
