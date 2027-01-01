import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, LifeBuoy, Search, Send } from 'lucide-react';
import { apiClient } from '@/shared/api/client';
import { safeErrorMessage } from '@/core/api/httpClient';
import GuideMarkdown from './GuideMarkdown';
import guide from './cafeOwnerGuide.md?raw';

// One collapsible card per "## " heading of the guide. The table of contents is not repeated.
const SECTIONS = guide.split(/\r?\n## /).slice(1)
  .map((chunk) => { const [title, ...body] = chunk.split(/\r?\n/); return { title, body: body.join('\n') }; })
  .filter((section) => section.title !== 'Contents');

function Contact() {
  const [category, setCategory] = useState('FEEDBACK');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const load = () => apiClient.get('/customer/support/feedback')
    .then((response) => { const data = response?.data ?? response; setHistory(Array.isArray(data) ? data : data?.items || data?.tickets || []); })
    .catch(() => {});
  useEffect(() => { void load(); }, []);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await apiClient.post('/customer/support/feedback', { submissionId: crypto.randomUUID(), category, message: message.trim() });
      const data = response?.data ?? response;
      setMessage('');
      setNotice(`Sent. Your reference is ${data?.ticketId || data?.id}.`);
      await load();
    } catch (failure) {
      setError(safeErrorMessage(failure, 'Could not send your message. Please try again.'));
    } finally { setBusy(false); }
  };

  return (
    <section aria-label="Contact HeyLane" className="rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="flex items-center gap-2 text-base font-bold !text-slate-900"><LifeBuoy className="h-5 w-5" />Contact HeyLane support</h2>
      <form onSubmit={submit} className="mt-3 space-y-3">
        <div className="flex gap-2">
          {[['FEEDBACK', 'I have a problem'], ['SUGGESTION', 'I have an idea']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={category === value} onClick={() => setCategory(value)} className={`rounded-full border px-3.5 py-2 text-xs font-bold ${category === value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-700'}`}>{label}</button>
          ))}
        </div>
        <textarea aria-label="Your message" rows={4} maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Tell us what happened, and on which screen." className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        {notice && <p role="status" className="text-sm font-semibold text-emerald-700">{notice}</p>}
        <button type="submit" disabled={busy || !message.trim()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-bold text-white disabled:opacity-50"><Send className="h-4 w-4" />{busy ? 'Sending…' : 'Send'}</button>
      </form>
      {history.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3">
          {history.slice(0, 10).map((ticket) => (
            <li key={ticket.id} className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              <p className="font-bold text-slate-900">{ticket.ticketNumber || ticket.ticketId} · {String(ticket.status || '').toLowerCase()}</p>
              {(ticket.messages || []).map((entry) => <p key={entry.id} className="mt-1">{entry.senderType === 'CUSTOMER' ? 'You' : 'Support'}: {entry.body}</p>)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function HelpSupportPage() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(SECTIONS[0]?.title);
  const needle = query.trim().toLowerCase();
  const shown = SECTIONS.filter((section) => `${section.title}\n${section.body}`.toLowerCase().includes(needle));

  return (
    <div className="owner-page-container mx-auto max-w-3xl space-y-3 pb-10">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold !text-slate-900"><BookOpen className="h-6 w-6" />Help &amp; Support</h1>
        <p className="mt-1 text-sm text-slate-600">The café owner’s guide, and a way to reach us.</p>
      </div>
      <label className="flex h-12 items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4">
        <Search className="h-4 w-4 shrink-0 text-slate-500" />
        <input aria-label="Search help" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search help, for example refund" className="min-w-0 flex-1 !border-0 !bg-transparent text-base !shadow-none !outline-none" />
      </label>
      {shown.map((section) => {
        const expanded = Boolean(needle) || open === section.title;
        return (
          <section key={section.title} className="rounded-2xl border border-slate-200 bg-white">
            <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? '' : section.title)} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left">
              <span className="text-[15px] font-bold text-slate-900">{section.title}</span>
              <ChevronDown className={`h-5 w-5 shrink-0 text-slate-600 transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </button>
            {expanded && <div className="border-t border-slate-100 px-4 py-3"><GuideMarkdown text={section.body} /></div>}
          </section>
        );
      })}
      {!shown.length && <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">Nothing matches “{query}”. Send us a message below.</p>}
      <Contact />
    </div>
  );
}
