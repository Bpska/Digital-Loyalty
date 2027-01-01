import React, { useState } from 'react';
import { apiClient } from '@/shared/api/client';
import { safeErrorMessage } from '@/core/api/httpClient';
import { createSecureId } from '@/shared/utils/secureId';

const ASK_EVERY = 30 * 86400000;

/** Asks the owner how a feature is working, about once a month. Answers go to HeyLane support. */
export default function OwnerFeedback({ feature }) {
  const key = `heylane_feedback_${feature}`;
  const due = () => Date.now() - Number(localStorage.getItem(key) || 0) > ASK_EVERY;
  const [open, setOpen] = useState(due);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [state, setState] = useState({ busy: false, message: '', sent: false });

  const later = () => { localStorage.setItem(key, String(Date.now())); setOpen(false); };
  const send = async (event) => {
    event.preventDefault();
    setState({ busy: true, message: '', sent: false });
    try {
      await apiClient.post('/customer/support/feedback', { submissionId: createSecureId(), category: 'Product feedback', message: `[${feature}] ${rating}/5. ${comment.trim()}`.trim() });
      localStorage.setItem(key, String(Date.now()));
      setState({ busy: false, message: 'Thank you. We use this to improve the rules.', sent: true });
    } catch (error) {
      setState({ busy: false, message: safeErrorMessage(error, 'Could not send. Please try again.'), sent: false });
    }
  };

  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className="text-xs font-bold text-slate-600 underline">Give feedback on {feature}</button>;
  }
  return (
    <form onSubmit={send} className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4">
      <p className="text-sm font-bold text-slate-900">How is {feature} working for your business?</p>
      {state.sent ? <p role="status" className="text-sm text-emerald-800">{state.message}</p> : (
        <>
          <div className="flex gap-2" role="group" aria-label="Rating out of 5">
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" aria-pressed={rating === value} onClick={() => setRating(value)} className={`h-11 w-11 rounded-xl border text-sm font-black ${rating === value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-800'}`}>{value}</button>
            ))}
          </div>
          <label className="block text-xs font-semibold text-slate-700">What would make it better? (optional)
            <input value={comment} maxLength={500} onChange={(event) => setComment(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm" />
          </label>
          {state.message && <p role="alert" className="text-xs font-bold text-rose-700">{state.message}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={state.busy || !rating} className="min-h-11 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white disabled:opacity-50">{state.busy ? 'Sending…' : 'Send'}</button>
            <button type="button" onClick={later} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700">Not now</button>
          </div>
        </>
      )}
    </form>
  );
}
