import React, { useEffect, useState } from 'react';
import { ShieldAlert, FileCheck2, Clock, Trash2, CheckCircle2, AlertTriangle, Plus } from 'lucide-react';
import { api, apiError } from '../../lib/api';
import { useAuth } from '../../store/authStore';

export const PrivacyCompliancePage = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('privacy:manage');
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [overview, setOverview] = useState(null);
  const [requests, setRequests] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [sweepResult, setSweepResult] = useState(null);

  const [newIncident, setNewIncident] = useState({
    regime: 'CERT_IN',
    category: 'Data Leak',
    severity: 'HIGH',
    title: '',
    description: '',
    affectedServices: 'apps/api, postgres',
    affectedUserCount: 0,
    personalDataAffected: true,
    remediationSteps: 'Sessions revoked, containment active',
  });

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, reqs, incs] = await Promise.all([
        api.get('/admin/privacy/overview'),
        api.get('/admin/privacy/requests'),
        api.get('/admin/privacy/incidents'),
      ]);
      setOverview(ov.data?.data ?? ov.data);
      setRequests(reqs.data?.data ?? reqs.data ?? []);
      setIncidents(incs.data?.data ?? incs.data ?? []);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleProcessRequest = async (id, status) => {
    const resolutionNote = window.prompt(`Resolution note for ${status}:`, 'Processed under DPDP compliance workflow');
    if (resolutionNote === null) return;
    try {
      await api.patch(`/admin/privacy/requests/${id}`, { status, resolutionNote });
      setNotice(`Privacy request marked ${status}.`);
      await loadAll();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const handleRetentionSweep = async () => {
    try {
      const res = await api.post('/admin/privacy/retention/sweep');
      setSweepResult(res.data?.data ?? res.data);
      setNotice('Retention & erasure purge sweep completed.');
      await loadAll();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const handleCreateIncident = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await api.post('/admin/privacy/incidents', {
        ...newIncident,
        affectedServices: newIncident.affectedServices
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        affectedUserCount: Number(newIncident.affectedUserCount || 0),
      });
      setNotice(`${newIncident.regime} incident created with statutory SLA tracking.`);
      setNewIncident((prev) => ({ ...prev, title: '', description: '' }));
      await loadAll();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const handleAdvanceIncident = async (id, status) => {
    const regulatorReference =
      status === 'REPORTED' ? window.prompt('Enter Regulator Reference / Acknowledgement ID:', `REF-${Date.now()}`) : undefined;
    if (status === 'REPORTED' && regulatorReference === null) return;
    try {
      await api.patch(`/admin/privacy/incidents/${id}`, { status, regulatorReference });
      setNotice(`Incident transitioned to ${status}.`);
      await loadAll();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const stats = overview?.stats ?? {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            India DPDP Act 2023 / Rules 2025 & CERT-In 2022
          </p>
          <h1 className="text-2xl font-bold text-slate-900">Privacy &amp; Compliance Center</h1>
          <p className="text-sm text-slate-600">
            Manage granular consents, DSAR &amp; erasure requests, retention sweeps, and 6h CERT-In / 72h DPBI incident reporting.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'overview', label: 'Overview & Consents' },
          { id: 'requests', label: `DSAR & Erasure (${requests.length})` },
          { id: 'retention', label: 'Retention & Tombstones' },
          { id: 'incidents', label: `CERT-In & DPDP Incidents (${incidents.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === item.id
                ? 'bg-emerald-700 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading compliance telemetry...
        </div>
      ) : null}

      {!loading && tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Screen-Time Opt-Ins</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{stats.screenTimeOptIns ?? 0}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Cart Funnel Opt-Ins</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{stats.cartFunnelOptIns ?? 0}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Open DSAR / Grievances</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{stats.openPrivacyRequests ?? 0}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Erasure Tombstones</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{stats.erasureTombstones ?? 0}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Open CERT-In (6h)</p>
              <p className="mt-1 text-2xl font-bold text-rose-700">{stats.openCertInIncidents ?? 0}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Open DPDP Breaches (72h)</p>
              <p className="mt-1 text-2xl font-bold text-rose-700">{stats.openDpdpIncidents ?? 0}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Recent Consent Grant / Withdrawal Events</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-4">User</th>
                    <th className="py-2 pr-4">Purpose</th>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Source</th>
                    <th className="py-2">Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {(overview?.recentConsentEvents ?? []).map((ev) => (
                    <tr key={ev.id} className="border-b border-slate-100">
                      <td className="py-2 pr-4 font-medium text-slate-800">{ev.user?.name || ev.userId}</td>
                      <td className="py-2 pr-4 font-mono text-xs text-slate-600">{ev.purpose}</td>
                      <td className="py-2 pr-4">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            ev.action === 'GRANTED' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {ev.action}
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-slate-600">{ev.source}</td>
                      <td className="py-2 text-slate-500">{new Date(ev.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                  {(overview?.recentConsentEvents ?? []).length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500">
                        No consent events recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {!loading && tab === 'requests' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Data Principal Rights &amp; Grievance Queue</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">User</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Details</th>
                  <th className="py-2 pr-4">Requested</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100">
                    <td className="py-2 pr-4 font-semibold text-slate-800">{r.requestType}</td>
                    <td className="py-2 pr-4 text-slate-700">{r.user?.name || r.userId || 'Purged'}</td>
                    <td className="py-2 pr-4">{r.status}</td>
                    <td className="py-2 pr-4 text-slate-600">{r.details || r.resolutionNote || '-'}</td>
                    <td className="py-2 pr-4 text-slate-500">{new Date(r.requestedAt).toLocaleString()}</td>
                    <td className="py-2 space-x-2">
                      {canManage && r.status !== 'COMPLETED' && r.status !== 'REJECTED' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleProcessRequest(r.id, 'COMPLETED')}
                            className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800"
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            onClick={() => handleProcessRequest(r.id, 'REJECTED')}
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      No DSAR or grievance requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && tab === 'retention' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Retention Schedule &amp; Backup Tombstone Enforcement</h2>
              <p className="text-sm text-slate-600">
                Purges expired soft-deleted accounts (`purgeAfter`), 90-day analytics, and 365-day KYC/GRC records while enforcing tombstones on backup restores.
              </p>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={handleRetentionSweep}
                className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <Trash2 className="h-4 w-4" />
                Run Retention Sweep
              </button>
            )}
          </div>

          {sweepResult && (
            <pre className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              {JSON.stringify(sweepResult, null, 2)}
            </pre>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(overview?.retentionPolicies ?? []).map((p) => (
              <div key={p.key} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{p.label}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {p.retentionDays} days
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{p.rule}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && tab === 'incidents' && (
        <div className="space-y-6">
          {canManage && (
            <form onSubmit={handleCreateIncident} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-emerald-700" />
                <h2 className="text-base font-semibold text-slate-900">Report Cyber / Personal Data Breach Incident</h2>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <label className="block text-xs font-medium text-slate-700">
                  Regulatory Regime
                  <select
                    value={newIncident.regime}
                    onChange={(e) =>
                      setNewIncident((p) => ({
                        ...p,
                        regime: e.target.value,
                        category:
                          e.target.value === 'CERT_IN'
                            ? 'Data Leak'
                            : 'Unauthorized disclosure of personal data',
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="CERT_IN">CERT-In (6-Hour Mandatory SLA)</option>
                    <option value="DPDP_BREACH">DPDP Act / DPBI (72-Hour SLA + User Notice)</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Category
                  <input
                    type="text"
                    required
                    value={newIncident.category}
                    onChange={(e) => setNewIncident((p) => ({ ...p, category: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Severity
                  <select
                    value={newIncident.severity}
                    onChange={(e) => setNewIncident((p) => ({ ...p, severity: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Incident Title
                  <input
                    type="text"
                    required
                    value={newIncident.title}
                    onChange={(e) => setNewIncident((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Staging unauthorized access probe / DPDP breach drill"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Affected Services (comma-separated)
                  <input
                    type="text"
                    value={newIncident.affectedServices}
                    onChange={(e) => setNewIncident((p) => ({ ...p, affectedServices: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <label className="block text-xs font-medium text-slate-700">
                Description &amp; Impact
                <textarea
                  required
                  rows={2}
                  value={newIncident.description}
                  onChange={(e) => setNewIncident((p) => ({ ...p, description: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <button
                type="submit"
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Create Statutory Incident
              </button>
            </form>
          )}

          <div className="space-y-3">
            {incidents.map((inc) => (
              <div key={inc.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-bold ${
                          inc.regime === 'CERT_IN' ? 'bg-indigo-100 text-indigo-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {inc.regime}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {inc.severity}
                      </span>
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                        {inc.status}
                      </span>
                    </div>
                    <h3 className="mt-1 font-semibold text-slate-900">{inc.title}</h3>
                    <p className="text-sm text-slate-600">{inc.description}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Due:{' '}
                      {inc.certInDueAt
                        ? `CERT-In 6h SLA (${new Date(inc.certInDueAt).toLocaleString()})`
                        : inc.dpbiDueAt
                        ? `DPBI 72h SLA (${new Date(inc.dpbiDueAt).toLocaleString()})`
                        : 'N/A'}
                      {inc.regulatorReference ? ` · Ref: ${inc.regulatorReference}` : ''}
                    </p>
                  </div>
                  {canManage && inc.status !== 'RESOLVED' && (
                    <div className="flex flex-wrap gap-2">
                      {inc.status === 'OPEN' && (
                        <button
                          type="button"
                          onClick={() => handleAdvanceIncident(inc.id, 'ACKNOWLEDGED')}
                          className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          Acknowledge
                        </button>
                      )}
                      {(inc.status === 'OPEN' || inc.status === 'ACKNOWLEDGED') && (
                        <button
                          type="button"
                          onClick={() => handleAdvanceIncident(inc.id, 'REPORTED')}
                          className="rounded bg-indigo-700 px-2.5 py-1 text-xs font-medium text-white"
                        >
                          Mark Reported
                        </button>
                      )}
                      {inc.regime === 'DPDP_BREACH' && inc.status === 'REPORTED' && (
                        <button
                          type="button"
                          onClick={() => handleAdvanceIncident(inc.id, 'USER_NOTIFIED')}
                          className="rounded bg-amber-600 px-2.5 py-1 text-xs font-medium text-white"
                        >
                          Notify Data Principals
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAdvanceIncident(inc.id, 'RESOLVED')}
                        className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {incidents.length === 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
                No compliance incidents recorded yet.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
