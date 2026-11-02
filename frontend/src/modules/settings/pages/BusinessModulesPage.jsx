import React, { useEffect, useState } from 'react';
import { settingsApi } from '@/modules/settings/api/settingsApi';

export default function BusinessModulesPage() {
  const [modules, setModules] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    settingsApi.getBusinessModules()
      .then((result) => setModules(result?.data ?? result ?? {}))
      .catch((requestError) => setError(requestError?.message || 'Could not load modules'))
      .finally(() => setLoading(false));
  }, []);

  const toggle = async (key, enabled) => {
    setSaving(key);
    setError('');
    try {
      await settingsApi.toggleBusinessModule(key, enabled);
      setModules((current) => ({ ...current, [key]: enabled }));
    } catch (requestError) {
      setError(requestError?.message || 'Could not update module');
    } finally {
      setSaving('');
    }
  };

  return (
    <main className="max-w-4xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Business modules</h1>
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {loading && <p>Loading modules…</p>}
      {!loading && Object.keys(modules).length === 0 && <p>No modules configured.</p>}
      {Object.entries(modules).map(([key, enabled]) => (
        <div key={key} className="flex items-center justify-between rounded border bg-white p-4">
          <span className="font-medium capitalize">{key.replaceAll('_', ' ')}</span>
          <button type="button" disabled={Boolean(saving)} onClick={() => toggle(key, !enabled)}
            className="rounded bg-teal-700 px-3 py-2 text-white disabled:opacity-50">
            {enabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>
      ))}
    </main>
  );
}
