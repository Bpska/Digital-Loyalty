import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiError } from '../../lib/api';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../store/authStore';

function PanelShell({ eyebrow, title, subtitle, children }) {
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

export function CtoPanelPage() {
  const { hasPermission } = useAuth();
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!hasPermission('health:read')) return;
    api.get('/admin/system-health/overview').then((r) => setHealth(r.data?.data ?? r.data)).catch((e) => setError(apiError(e)));
  }, []);
  return (
    <PanelShell eyebrow="INTERNAL PANELS · CTO" title="CTO Panel" subtitle="Infrastructure, API reliability, database backups, and security posture.">
      {error && <div className="master-error">{error}</div>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/system-health" className="panel p-5 hover:border-emerald-500">
          <h3 className="font-semibold text-slate-900">System Health &amp; Incidents</h3>
          <p className="text-xs text-slate-500 mt-1">Open incidents: {health?.incidents?.open ?? '—'} · Last backup: {health?.backups?.latestStatus ?? '—'}</p>
        </Link>
        <Link to="/agents" className="panel p-5 hover:border-emerald-500">
          <h3 className="font-semibold text-slate-900">AI Agents &amp; MCP</h3>
          <p className="text-xs text-slate-500 mt-1">Manage platform agent credentials and API access.</p>
        </Link>
        <Link to="/audit-logs" className="panel p-5 hover:border-emerald-500">
          <h3 className="font-semibold text-slate-900">Audit Trail</h3>
          <p className="text-xs text-slate-500 mt-1">Inspect immutable platform &amp; tenant audit logs.</p>
        </Link>
      </div>
    </PanelShell>
  );
}

function FeedbackPhoto({ ticketId, photoId, number }) {
  const [open, setOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const controller = new AbortController();
    let url;
    api.get(`/admin/support/tickets/${ticketId}/photos/${photoId}`, {
      responseType: 'blob',
      signal: controller.signal,
    }).then((image) => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(image);
      setImageUrl(url);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, photoId, ticketId]);

  return (
    <div className="space-y-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setImageUrl('');
          setFailed(false);
          setOpen(!open);
        }}
        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
      >
        {open ? 'Hide' : 'View'} photo {number}
      </button>
      {open && (imageUrl
        ? <img src={imageUrl} alt={`Customer attachment ${number}`} className="max-h-72 w-auto max-w-full rounded-lg border" />
        : <p role="status" className="text-xs text-slate-600">{failed ? 'Could not load this photo.' : 'Loading photo…'}</p>)}
    </div>
  );
}

const feedbackLabel = (category) =>
  category === 'FEEDBACK' ? 'Feedback' : category === 'SUGGESTION' ? 'Suggestion' : '';

function SupportTeamWorkspace({ eyebrow, title, subtitle, team }) {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('support:manage');
  const canEscalate = hasPermission('support:escalate');
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [feedbackOnly, setFeedbackOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const loadSequence = useRef(0);
  const [replyText, setReplyText] = useState('');
  const [handoverNote, setHandoverNote] = useState('');
  const [handoverTo, setHandoverTo] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    const sequence = ++loadSequence.current;
    setError('');
    setLoading(true);
    try {
      const res = await api.get('/admin/support/overview', {
        params: { team, ...(feedbackOnly ? { feedbackOnly: true } : {}) },
      });
      if (sequence !== loadSequence.current) return;
      const payload = res.data?.data ?? res.data;
      setData(payload);
      setSelected((previous) => (payload.tickets || []).find((ticket) => ticket.id === previous?.id) ?? null);
    } catch (e) {
      if (sequence === loadSequence.current) setError(apiError(e));
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    return () => { loadSequence.current++; };
  }, [team, feedbackOnly]);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    try {
      const res = await api.post(`/admin/support/tickets/${selected.id}/reply`, { body: replyText.trim() });
      setReplyText('');
      const updated = res.data?.data ?? res.data;
      setSelected((previous) => previous?.id === updated.id ? { ...previous, ...updated } : previous);
      await load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const handleEscalate = async (targetTeam) => {
    if (!selected) return;
    const reason = window.prompt(`Reason for escalating ${selected.ticketNumber} to ${targetTeam}:`, 'Requires specialist team review');
    if (!reason) return;
    try {
      await api.post(`/admin/support/tickets/${selected.id}/escalate`, { targetTeam, reason });
      setNotice(`Ticket ${selected.ticketNumber} escalated to ${targetTeam}.`);
      await load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const handleResolve = async () => {
    if (!selected) return;
    try {
      await api.patch(`/admin/support/tickets/${selected.id}/resolve`);
      setNotice(`Ticket ${selected.ticketNumber} resolved.`);
      await load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const handleHandover = async (e) => {
    e.preventDefault();
    if (!handoverNote.trim()) return;
    try {
      await api.post('/admin/support/handovers', {
        team,
        toUserId: handoverTo || null,
        handoverNote: handoverNote.trim(),
      });
      setHandoverNote('');
      setNotice('Shift handover logged and open/urgent tickets transferred.');
      await load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const tickets = data?.tickets ?? [];

  return (
    <PanelShell eyebrow={eyebrow} title={title} subtitle={subtitle}>
      {error && <div className="master-error">{error}</div>}
      {notice && <div className="master-success">{notice}</div>}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
        <div className="panel p-3"><strong>On Duty ({team})</strong><p className="text-xl font-bold mt-1">{data?.onDutyByTeam?.[team] ?? 0}</p></div>
        <div className="panel p-3"><strong>Waiting / Queued</strong><p className="text-xl font-bold mt-1">{data?.waitingCount ?? 0}</p></div>
        <div className="panel p-3"><strong>Overdue SLA</strong><p className="text-xl font-bold text-rose-700 mt-1">{data?.overdueCount ?? 0}</p></div>
        <div className="panel p-3"><strong>Escalated</strong><p className="text-xl font-bold text-amber-700 mt-1">{data?.escalatedCount ?? 0}</p></div>
        <div className="panel p-3"><strong>24/7 Gaps</strong><p className="text-xl font-bold mt-1">{data?.coverageGapsCount ?? 0}</p></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 panel p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-sm text-slate-900">
              {feedbackOnly ? 'Feedback & Suggestions' : `${team} Ticket Queue`} ({tickets.length})
            </h3>
            <button type="button" onClick={load} disabled={loading} className="text-sm font-medium text-emerald-800 disabled:text-slate-500">
              {loading ? 'Loading…' : 'Refresh'}
            </button>
          </div>
          {team === 'COMMON' && (
            <div className="flex flex-wrap gap-2 pb-2" aria-label="Ticket filters">
              {[[false, 'All tickets'], [true, 'Feedback & Suggestions']].map(([value, label]) => (
                <button
                  type="button"
                  key={label}
                  aria-pressed={feedbackOnly === value}
                  onClick={() => {
                    if (feedbackOnly === value) return;
                    setFeedbackOnly(value);
                    setSelected(null);
                    setReplyText('');
                    setData(null);
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${feedbackOnly === value ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-600'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {tickets.map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => {
                  setSelected(t);
                  setReplyText('');
                }}
                className={`w-full text-left rounded-xl border p-3 text-xs ${selected?.id === t.id ? 'border-emerald-600 bg-emerald-50/40' : 'border-slate-200'}`}
              >
                <div className="flex justify-between font-semibold">
                  <span>{t.ticketNumber} · {t.priority}</span>
                  <span>{t.status}</span>
                </div>
                <p className="text-slate-700 mt-1 truncate">{t.subject}</p>
                {feedbackLabel(t.category) && <p className="mt-1 font-medium text-emerald-800">{feedbackLabel(t.category)}{t.photos?.length > 0 ? ` · ${t.photos.length} ${t.photos.length === 1 ? 'photo' : 'photos'}` : ''}</p>}
              </button>
            ))}
            {!loading && tickets.length === 0 && (
              <p className="text-xs text-slate-500">{feedbackOnly ? 'No feedback or suggestions in this queue.' : `No tickets in ${team} queue.`}</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 panel p-4 space-y-3">
          {selected ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                <div>
                  <h3 className="font-semibold text-sm">{selected.ticketNumber} — {selected.subject}</h3>
                  <p className="text-xs text-slate-500">Team: {selected.team} · Status: {selected.status}</p>
                </div>
                <div className="flex gap-2">
                  {canEscalate && ['COMMON', 'TECHNICAL', 'PAYMENT'].filter((x) => x !== selected.team).map((target) => (
                    <button key={target} type="button" onClick={() => handleEscalate(target)} className="rounded border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
                      Escalate → {target}
                    </button>
                  ))}
                  {canManage && selected.status !== 'RESOLVED' && (
                    <button type="button" onClick={handleResolve} className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white">Resolve</button>
                  )}
                </div>
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
                {(selected.messages ?? []).map((m) => (
                  <div key={m.id} className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <strong>{m.senderName} ({m.senderType})</strong>
                      <span>{new Date(m.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-800">{m.body}</p>
                  </div>
                ))}
              </div>
              {selected.photos?.length > 0 && (
                <section className="space-y-2 rounded-lg border border-slate-200 p-3">
                  <h4 className="text-sm font-semibold text-slate-900">Attached photos</h4>
                  <div className="flex flex-wrap gap-3">
                    {selected.photos.map((photo, index) => (
                      <FeedbackPhoto key={photo.id} ticketId={selected.id} photoId={photo.id} number={index + 1} />
                    ))}
                  </div>
                </section>
              )}
              {canManage && (
                <form onSubmit={handleReply} className="flex gap-2">
                  <input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Reply to customer..." className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
                  <button type="submit" className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white">Send Reply</button>
                </form>
              )}
            </>
          ) : (
            <p className="text-xs text-slate-500">Select a ticket to view its conversation history, reply, or escalate.</p>
          )}
        </div>
      </div>

      {canManage && (
        <form onSubmit={handleHandover} className="panel p-4 space-y-2 text-xs">
          <h3 className="font-semibold text-sm text-slate-900">Shift Handover ({team})</h3>
          <textarea rows={2} required value={handoverNote} onChange={(e) => setHandoverNote(e.target.value)} placeholder="Summarize open/urgent tickets and pending follow-ups for the next shift..." className="w-full rounded-lg border border-slate-300 p-2" />
          <div className="flex gap-2 items-center">
            <input value={handoverTo} onChange={(e) => setHandoverTo(e.target.value)} placeholder="Next shift User ID (optional; blank keeps in team queue)" className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5" />
            <button type="submit" className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white">Submit Handover</button>
          </div>
        </form>
      )}
    </PanelShell>
  );
}

export function CommonSupportPanelPage() {
  return <SupportTeamWorkspace eyebrow="INTERNAL PANELS · COMMON SUPPORT" title="Common Support Panel" subtitle="General customer & business inquiries, live queue, and shift handovers." team="COMMON" />;
}

export function TechSupportPanelPage() {
  return <SupportTeamWorkspace eyebrow="INTERNAL PANELS · TECHNICAL SUPPORT" title="Technical Support Panel" subtitle="Technical bugs, API/app issues, escalations, and shift handovers." team="TECHNICAL" />;
}

export function PaymentSupportPanelPage() {
  return <SupportTeamWorkspace eyebrow="INTERNAL PANELS · PAYMENT SUPPORT" title="Payment Support Panel" subtitle="Platform & booking payment issues, refunds, escalations, and shift handovers." team="PAYMENT" />;
}
