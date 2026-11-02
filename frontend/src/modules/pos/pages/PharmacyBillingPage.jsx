import React, { useEffect, useState } from 'react';
import { posApi } from '@/modules/pos/api/posApi';

export default function PharmacyBillingPage() {
  const [medicines, setMedicines] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let current = true;
    posApi.getCatalogueItems({ search: '' })
      .then((items) => {
        if (current) setMedicines((Array.isArray(items) ? items : []).filter((item) => item.drugSchedule || item.requiresPrescription));
      })
      .catch((requestError) => {
        if (current) setError(requestError?.message || 'Could not load medicine catalogue');
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => { current = false; };
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <h1 className="text-2xl font-bold text-slate-900">Pharmacy billing</h1>
      {error && <p role="alert" className="mt-4 rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {loading && <p className="mt-4">Loading medicines…</p>}
      {!loading && medicines.length === 0 && <p className="mt-4">No medicines in the live catalogue.</p>}
      <ul className="mt-6 space-y-2">
        {medicines.map((medicine) => (
          <li key={medicine.id} className="rounded border border-slate-200 bg-white p-3">
            {medicine.name}{medicine.drugSchedule ? ` · Schedule ${medicine.drugSchedule}` : ''}
          </li>
        ))}
      </ul>
      <p className="mt-8 rounded border border-amber-200 bg-amber-50 p-4 text-amber-900">
        Dispensing is unavailable until batch selection, prescription checks, and invoice creation are connected to the sales API.
      </p>
    </main>
  );
}
