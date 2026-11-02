import React, { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { hotelApi } from '../api/hotelApi';

export default function NightAuditPage() {
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAudits = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await hotelApi.getNightAudit();
      setAudits(Array.isArray(result) ? result : result?.data || []);
    } catch (err) {
      setAudits([]);
      setError(err?.message || 'Could not load night audit history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadAudits(); }, []);

  const money = (value) =>
    value == null ? '—' : new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(Number(value));

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Night audit</h1>
          <p className="text-sm text-slate-500">Recorded audit history for this property.</p>
        </div>
        <button type="button" onClick={loadAudits} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
        <AlertTriangle className="mt-0.5 shrink-0" size={18} />
        <p className="text-sm">Night audit execution is unavailable until booking and folio totals can be reconciled. No day-end figures will be posted from sample data.</p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? (
        <p className="text-sm text-slate-500">Loading audit history…</p>
      ) : audits.length === 0 ? (
        <p className="rounded-xl border bg-white p-6 text-sm text-slate-500">No audit records found.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-3">Business date</th>
                <th className="p-3">Room revenue</th>
                <th className="p-3">Total revenue</th>
                <th className="p-3">Tax collected</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {audits.map((audit) => (
                <tr key={audit.id} className="border-t">
                  <td className="p-3">{String(audit.businessDate || '').slice(0, 10)}</td>
                  <td className="p-3">{money(audit.roomRevenue)}</td>
                  <td className="p-3">{money(audit.totalRevenue)}</td>
                  <td className="p-3">{money(audit.taxCollected)}</td>
                  <td className="p-3">{audit.isLocked ? 'Locked' : 'Open'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
