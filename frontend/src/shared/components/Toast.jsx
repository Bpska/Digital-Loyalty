import React from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

const TONES = {
  success: { icon: CheckCircle2, mark: 'text-emerald-600' },
  error: { icon: AlertCircle, mark: 'text-rose-600' },
  info: { icon: CheckCircle2, mark: 'text-slate-700' },
};

/**
 * A short message at the bottom right, just above the footer. `raised` lifts it clear of a bar at the bottom, such as Confirm Bill.
 * It floats over the page, so nothing moves when it appears.
 */
export default function Toast({ message, tone = 'success', onClose, raised = false }) {
  if (!message) return null;
  const { icon: Icon, mark } = TONES[tone];
  return createPortal(
    <div role={tone === 'error' ? 'alert' : 'status'} className={`fixed ${raised ? 'bottom-36 lg:bottom-28' : 'bottom-20 lg:bottom-11'} right-3 z-[80] flex w-max max-w-[min(22rem,calc(100vw-1.5rem))] items-center gap-2.5 rounded-2xl border border-slate-200 py-2 pl-3 pr-2 text-xs font-bold text-slate-900 shadow-xl animate-in fade-in slide-in-from-bottom-2 motion-reduce:animate-none lg:right-4`} style={{ backgroundColor: '#fff' }}>
      <Icon aria-hidden="true" className={`h-4 w-4 shrink-0 ${mark}`} />
      <span className="min-w-0">{message}</span>
      {onClose && <button type="button" aria-label="Dismiss" onClick={onClose} className="grid h-7 w-7 !min-h-0 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100"><X className="h-3.5 w-3.5" /></button>}
    </div>,
    document.body,
  );
}
