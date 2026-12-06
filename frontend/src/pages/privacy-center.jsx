import React, { useEffect, useState } from 'react';
import { httpClient } from '@/core/api/httpClient';

export default function PrivacyCenterPage() {
  const [center, setCenter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [grievanceText, setGrievanceText] = useState('');
  const [exportJson, setExportJson] = useState('');

  const loadCenter = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await httpClient.get('/customer/privacy/center');
      setCenter(res.data?.data ?? res.data);
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Sign in to manage your personal privacy controls.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCenter();
  }, []);

  const handleToggleConsent = async (purpose, nextGranted) => {
    setError('');
    setNotice('');
    try {
      const res = await httpClient.put('/customer/privacy/consents', {
        consents: { [purpose]: nextGranted },
        source: 'WEB',
      });
      setCenter(res.data?.data ?? res.data);
      setNotice(
        nextGranted
          ? `Consent granted for ${purpose}.`
          : `Consent withdrawn for ${purpose}. Optional telemetry stopped and cleared.`,
      );
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to update consent preference.');
    }
  };

  const handleExport = async () => {
    setError('');
    try {
      const res = await httpClient.get('/customer/privacy/export');
      const payload = res.data?.data ?? res.data;
      setExportJson(JSON.stringify(payload, null, 2));
      setNotice('Personal data export generated.');
      await loadCenter();
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to export personal data.');
    }
  };

  const handleErase = async () => {
    if (!window.confirm('Request permanent DPDP account erasure? All active sessions and optional tracking data will be revoked and purged.')) {
      return;
    }
    setError('');
    try {
      await httpClient.delete('/customer/privacy/erasure', {
        data: { reason: 'User requested erasure from Web Privacy Center' },
      });
      setNotice('Erasure completed: sessions revoked, devices deregistered, and tombstone recorded.');
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to process erasure request.');
    }
  };

  const handleGrievance = async (e) => {
    e.preventDefault();
    if (!grievanceText.trim()) return;
    setError('');
    try {
      await httpClient.post('/customer/privacy/grievance', { details: grievanceText.trim(), requestType: 'GRIEVANCE' });
      setGrievanceText('');
      setNotice('Privacy grievance submitted. SLA: 24h acknowledgement / 15-day resolution.');
      await loadCenter();
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to submit grievance.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
          India DPDP Act 2023 · Data Principal Rights
        </p>
        <h1 className="text-2xl font-bold text-slate-900">HeyLane Privacy Center</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage optional analytics consents, download your personal data, submit grievances, or request erasure.
        </p>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
      {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading Privacy Center...</div>
      ) : center ? (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Granular Purpose Consents</h2>
              <span className="text-xs text-slate-500">Policy: {center.policyVersion}</span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-800">{center.essentialProcessing?.label}</span>
                <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700">Always Active</span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{center.essentialProcessing?.description}</p>
            </div>

            {(center.consents ?? []).map((item) => (
              <div key={item.purpose} className="flex items-start justify-between gap-4 rounded-lg border border-slate-200 p-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                  <p className="text-xs text-slate-600">{item.description}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{item.legalBasis}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleConsent(item.purpose, !item.granted)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    item.granted
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.granted ? 'Granted (Withdraw)' : 'Declined (Enable)'}
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-base font-semibold text-slate-900">Export &amp; Erasure (DPDP s.11–12)</h2>
              <p className="text-xs text-slate-600">
                Download a JSON copy of your profile, consents, bookings, and loyalty balances, or permanently erase your account.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExport}
                  className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Download My Data (JSON)
                </button>
                <button
                  type="button"
                  onClick={handleErase}
                  className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Request Account Erasure
                </button>
              </div>
            </div>

            <form onSubmit={handleGrievance} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-base font-semibold text-slate-900">Grievance Officer (DPDP s.13)</h2>
              <p className="text-xs text-slate-600">
                Contact: {center.grievanceOfficer?.email} · Resolution SLA: {center.grievanceOfficer?.resolutionSlaDays} days
              </p>
              <textarea
                rows={2}
                value={grievanceText}
                onChange={(e) => setGrievanceText(e.target.value)}
                placeholder="Describe your privacy concern or correction request..."
                className="w-full rounded-lg border border-slate-300 p-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Submit Grievance
              </button>
            </form>
          </div>

          {exportJson && (
            <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-900 p-4 text-xs text-slate-100">
              {exportJson}
            </pre>
          )}
        </>
      ) : null}
    </div>
  );
}
