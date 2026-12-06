import React, { useEffect, useState } from 'react';
import { Clock, AlertTriangle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { api, apiError } from '../../lib/api';
import { useAuth } from '../../store/authStore';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TEAMS = ['COMMON', 'TECHNICAL', 'PAYMENT'];

const fmtMin = (m) => {
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
};

export function SupportShiftsSection({ staffList = [] }) {
  const { hasPermission } = useAuth();
  const canEditShifts = hasPermission('support:shifts');
  const [roster, setRoster] = useState({ shifts: [], overlaps: [], unfilledShiftIds: [], coverageGaps: [], timezone: 'Asia/Kolkata' });
  const [teamFilter, setTeamFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({
    team: 'COMMON',
    dayOfWeek: 1,
    startTime: '22:00',
    endTime: '06:00',
    assignedUserId: '',
    backupUserId: '',
    agentStatus: 'ONLINE',
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/support/shifts', { params: teamFilter ? { team: teamFilter } : {} });
      const payload = res?.data?.data ?? res?.data;
      if (payload && Array.isArray(payload.shifts)) {
        setRoster(payload);
      }
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [teamFilter]);

  const toMinutes = (hhmm) => {
    const [h, m] = String(hhmm || '00:00').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await api.post('/admin/support/shifts', {
        team: form.team,
        dayOfWeek: Number(form.dayOfWeek),
        startMinute: toMinutes(form.startTime),
        endMinute: toMinutes(form.endTime),
        timezone: 'Asia/Kolkata',
        assignedUserId: form.assignedUserId || null,
        backupUserId: form.backupUserId || null,
        agentStatus: form.agentStatus,
      });
      setNotice('Support shift added to weekly roster.');
      await load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const handleStatusChange = async (id, agentStatus) => {
    try {
      await api.patch(`/admin/support/shifts/${id}`, { agentStatus });
      await load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/support/shifts/${id}`);
      await load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <section className="panel p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">24/7 Support Shifts &amp; Weekly Roster ({roster.timezone})</h2>
          <p className="text-xs text-slate-500">
            Assign internal staff to Common, Technical, or Payment Support. Supports overnight shifts and tracks live availability separately from scheduled coverage.
          </p>
        </div>
        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
        >
          <option value="">All Teams</option>
          {TEAMS.map((t) => <option key={t} value={t}>{t} Support</option>)}
        </select>
      </div>

      {error && <div className="master-error">{error}</div>}
      {notice && <div className="master-success">{notice}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <strong className="text-slate-800">Overlapping Assignments: {roster.overlaps?.length ?? 0}</strong>
          <p className="text-slate-500 mt-0.5">Same staff member double-booked on a team/day</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <strong className="text-slate-800">Unfilled Shifts: {roster.unfilledShiftIds?.length ?? 0}</strong>
          <p className="text-slate-500 mt-0.5">Scheduled shifts without a primary agent</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
          <strong className="text-amber-900">24/7 Coverage Gaps: {roster.coverageGaps?.length ?? 0} team-day(s)</strong>
          <p className="text-amber-700 mt-0.5">Team/days with uncovered hours in the 24h cycle</p>
        </div>
      </div>

      {canEditShifts && (
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2 items-end rounded-xl border border-slate-200 bg-[#f7faf7] p-3 text-xs">
          <label className="block">
            Team
            <select value={form.team} onChange={(e) => setForm((p) => ({ ...p, team: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5">
              {TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label className="block">
            Day
            <select value={form.dayOfWeek} onChange={(e) => setForm((p) => ({ ...p, dayOfWeek: Number(e.target.value) }))} className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5">
              {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
            </select>
          </label>
          <label className="block">
            Start (IST)
            <input type="time" value={form.startTime} onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5" />
          </label>
          <label className="block">
            End (IST)
            <input type="time" value={form.endTime} onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5" />
          </label>
          <label className="block">
            Primary Staff
            <select value={form.assignedUserId} onChange={(e) => setForm((p) => ({ ...p, assignedUserId: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5">
              <option value="">Unfilled</option>
              {staffList.map((s) => <option key={s.userId || s.id} value={s.userId || s.id}>{s.name || s.user?.name}</option>)}
            </select>
          </label>
          <label className="block">
            Backup Staff
            <select value={form.backupUserId} onChange={(e) => setForm((p) => ({ ...p, backupUserId: e.target.value }))} className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5">
              <option value="">None</option>
              {staffList.map((s) => <option key={s.userId || s.id} value={s.userId || s.id}>{s.name || s.user?.name}</option>)}
            </select>
          </label>
          <button type="submit" className="flex items-center justify-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 font-semibold text-white hover:bg-emerald-800">
            <Plus size={14} /> Add Shift
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-xs text-slate-500">Loading weekly roster...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase">
                <th className="py-2 pr-3">Team</th>
                <th className="py-2 pr-3">Day</th>
                <th className="py-2 pr-3">Window ({roster.timezone})</th>
                <th className="py-2 pr-3">Primary Staff</th>
                <th className="py-2 pr-3">Backup</th>
                <th className="py-2 pr-3">Live Availability</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(roster.shifts ?? []).map((s) => (
                <tr key={s.id} className="border-b border-slate-100">
                  <td className="py-2 pr-3 font-semibold text-slate-800">{s.team}</td>
                  <td className="py-2 pr-3">{DAYS[s.dayOfWeek]}</td>
                  <td className="py-2 pr-3 font-mono">
                    {fmtMin(s.startMinute)} – {fmtMin(s.endMinute)} {s.isOvernight && <span className="ml-1 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] text-indigo-800">Overnight</span>}
                  </td>
                  <td className="py-2 pr-3">{s.assignedUser?.name || <span className="text-rose-600 font-semibold">Unfilled</span>}</td>
                  <td className="py-2 pr-3 text-slate-500">{s.backupUser?.name || '—'}</td>
                  <td className="py-2 pr-3">
                    {canEditShifts ? (
                      <select
                        value={s.agentStatus}
                        onChange={(e) => handleStatusChange(s.id, e.target.value)}
                        className="rounded border border-slate-300 px-2 py-0.5 text-xs"
                      >
                        <option value="ONLINE">ONLINE</option>
                        <option value="BREAK">BREAK</option>
                        <option value="OFFLINE">OFFLINE</option>
                      </select>
                    ) : (
                      <span>{s.agentStatus}</span>
                    )}
                    {s.isLiveAvailable && <span className="ml-1.5 text-emerald-700 font-semibold">● On Duty</span>}
                  </td>
                  <td className="py-2">
                    {canEditShifts && (
                      <button type="button" onClick={() => handleDelete(s.id)} className="text-rose-600 hover:underline">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {(roster.shifts ?? []).length === 0 && (
                <tr><td colSpan={7} className="py-4 text-center text-slate-500">No support shifts scheduled yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
