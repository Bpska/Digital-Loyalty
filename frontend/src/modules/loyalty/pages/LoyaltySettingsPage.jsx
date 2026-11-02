import React, { useEffect, useState } from 'react';
import { loyaltyApi } from '@/modules/loyalty/api/loyaltyApi';

export default function LoyaltySettingsPage() {
  const [program, setProgram] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loyaltyApi.getLoyaltyProgram()
      .then((result) => setProgram(result?.data ?? result))
      .catch((requestError) => setError(requestError?.message || 'Could not load loyalty program'));
  }, []);

  const update = (key, value) => setProgram((current) => ({ ...current, [key]: value }));
  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const result = await loyaltyApi.configureLoyaltyProgram({
        name: program.name,
        earnPointsPerRupee: String(program.earnPointsPerRupee),
        redemptionValuePerPoint: String(program.redemptionValuePerPoint),
        minRedeemPoints: Number(program.minRedeemPoints),
        maxRedeemPercent: String(program.maxRedeemPercent),
        pointsValidityDays: Number(program.pointsValidityDays),
      });
      setProgram(result?.data ?? result);
      setMessage('Loyalty program saved.');
    } catch (requestError) {
      setError(requestError?.message || 'Could not save loyalty program');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="max-w-3xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Loyalty settings</h1>
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {message && <p className="rounded bg-emerald-50 p-3 text-emerald-800">{message}</p>}
      {!program && !error && <p>Loading loyalty program…</p>}
      {program && <form onSubmit={save} className="space-y-4 rounded border bg-white p-5">
        {[
          ['name', 'Program name', 'text'],
          ['earnPointsPerRupee', 'Points earned per rupee', 'number'],
          ['redemptionValuePerPoint', 'Value per point', 'number'],
          ['minRedeemPoints', 'Minimum redeem points', 'number'],
          ['maxRedeemPercent', 'Maximum redemption percent', 'number'],
          ['pointsValidityDays', 'Points validity in days', 'number'],
        ].map(([key, label, type]) => (
          <label key={key} className="block">
            <span className="mb-1 block text-sm font-medium">{label}</span>
            <input required type={type} step={type === 'number' ? 'any' : undefined} value={program[key] ?? ''}
              onChange={(event) => update(key, event.target.value)} className="w-full rounded border p-2" />
          </label>
        ))}
        <button disabled={saving} className="rounded bg-teal-700 px-4 py-2 text-white disabled:opacity-50">Save</button>
      </form>}
    </main>
  );
}
