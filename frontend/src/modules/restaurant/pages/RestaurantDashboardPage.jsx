import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

export default function RestaurantDashboardPage() {
  const activeBranch = useMockSessionStore((state) => state.getActiveBranch());
  const [tables, setTables] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeBranch?.id) {
      setTables([]);
      return;
    }
    restaurantApi.getFloorPlan(activeBranch.id)
      .then((result) => setTables(Array.isArray(result?.tables) ? result.tables : []))
      .catch((requestError) => setError(requestError?.message || 'Could not load restaurant floor'));
  }, [activeBranch?.id]);

  const occupied = tables.filter((table) => Boolean(table.activeSession) || table.status === 'OCCUPIED').length;
  return (
    <main className="max-w-5xl space-y-5 p-6">
      <h1 className="text-2xl font-bold">Restaurant dashboard</h1>
      <p>Branch: {activeBranch?.name || 'No branch selected'}</p>
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded border bg-white p-4">Configured tables: {tables.length}</div>
        <div className="rounded border bg-white p-4">Occupied tables: {occupied}</div>
        <div className="rounded border bg-white p-4">Available tables: {tables.length - occupied}</div>
      </div>
      <nav className="flex flex-wrap gap-3">
        <Link to="/restaurant/tables" className="rounded bg-teal-700 px-4 py-2 text-white">Floor plan</Link>
        <Link to="/restaurant/kds" className="rounded bg-teal-700 px-4 py-2 text-white">Kitchen tickets</Link>
        <Link to="/restaurant/recipes" className="rounded bg-teal-700 px-4 py-2 text-white">Recipes</Link>
      </nav>
      <p className="text-slate-600">Sales and customer metrics are unavailable until reporting endpoints are connected.</p>
    </main>
  );
}
