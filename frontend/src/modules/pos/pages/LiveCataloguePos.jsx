import React, { useEffect, useState } from 'react';
import { posApi } from '@/modules/pos/api/posApi';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';

export default function LiveCataloguePos({ title }) {
  const activeBranch = useMockSessionStore((state) => state.getActiveBranch());
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let current = true;
    setLoading(true);
    posApi.getCatalogueItems()
      .then((result) => {
        if (current) setItems(Array.isArray(result) ? result : []);
      })
      .catch((requestError) => {
        if (current) setError(requestError?.message || 'Could not load catalogue');
      })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-slate-600">Branch: {activeBranch?.name || 'No branch selected'}</p>
      {error && <p role="alert" className="mt-4 rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {loading && <p className="mt-4">Loading catalogue…</p>}
      {!loading && items.length === 0 && <p className="mt-4">No items in the live catalogue.</p>}
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.id} className="rounded border border-slate-200 bg-white p-4">
            <div className="font-semibold">{item.name}</div>
            <div className="mt-1 text-sm text-slate-500">{item.category?.name || 'Uncategorized'}</div>
            <div className="mt-2">{item.variants?.[0]?.prices?.[0]?.price != null || item.mrp != null ? `₹${item.variants?.[0]?.prices?.[0]?.price ?? item.mrp}` : 'Price unavailable'}</div>
          </li>
        ))}
      </ul>
      <p className="mt-8 rounded border border-amber-200 bg-amber-50 p-4 text-amber-900">
        Billing is unavailable until the cart is connected to a real branch, terminal, stock location and sales document.
      </p>
    </main>
  );
}
