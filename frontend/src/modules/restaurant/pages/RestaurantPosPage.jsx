import React, { useEffect, useState } from 'react';
import { restaurantApi } from '../api/restaurantApi';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';

export default function RestaurantPosPage() {
  const activeBranch = useMockSessionStore((state) => state.getActiveBranch());
  const [tables, setTables] = useState([]);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeBranch?.id) {
      setTables([]);
      setItems([]);
      return;
    }
    let current = true;
    setLoading(true);
    setError('');
    Promise.all([
      restaurantApi.getFloorPlan(activeBranch.id),
      restaurantApi.getItems({ kind: 'RECIPE' }),
    ]).then(([setup, catalogue]) => {
      if (!current) return;
      setTables(Array.isArray(setup?.tables) ? setup.tables : []);
      setItems(Array.isArray(catalogue?.data) ? catalogue.data : Array.isArray(catalogue) ? catalogue : []);
    }).catch((requestError) => {
      if (current) {
        setTables([]);
        setItems([]);
        setError(requestError?.message || 'Could not load restaurant data');
      }
    }).finally(() => {
      if (current) setLoading(false);
    });
    return () => { current = false; };
  }, [activeBranch?.id]);

  return (
    <main className="min-h-screen bg-slate-900 p-6 text-slate-100">
      <h1 className="text-2xl font-bold">Restaurant POS</h1>
      <p className="mt-2 text-slate-300">Branch: {activeBranch?.name || 'No branch selected'}</p>
      {error && <p role="alert" className="mt-4 rounded bg-rose-900 p-3">{error}</p>}
      {loading && <p className="mt-4">Loading live restaurant data…</p>}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-lg font-semibold">Dining tables</h2>
          {tables.length === 0 && <p className="mt-2 text-slate-400">No tables configured.</p>}
          <ul className="mt-3 space-y-2">{tables.map((table) => (
            <li key={table.id} className="rounded border border-slate-700 p-3">
              {table.name || table.code} · {table.status || 'Status unavailable'}
            </li>
          ))}</ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold">Menu items</h2>
          {items.length === 0 && <p className="mt-2 text-slate-400">No menu items configured.</p>}
          <ul className="mt-3 space-y-2">{items.map((item) => (
            <li key={item.id} className="rounded border border-slate-700 p-3">
              {item.name}
            </li>
          ))}</ul>
        </section>
      </div>
      <p className="mt-8 rounded border border-amber-700 bg-amber-950 p-4 text-amber-100">
        Order entry is unavailable until a terminal, table session, tax location and live catalogue variants are connected to the order API.
      </p>
    </main>
  );
}
