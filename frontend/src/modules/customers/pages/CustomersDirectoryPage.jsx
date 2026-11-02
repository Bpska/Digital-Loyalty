import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { customersApi } from '@/modules/customers/api/customersApi';

export default function CustomersDirectoryPage() {
  const [wallets, setWallets] = useState([]);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    customersApi.getLoyaltyWallets()
      .then((result) => setWallets(Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : []))
      .catch((requestError) => setError(requestError?.message || 'Could not load customer wallets'));
  }, []);

  const visible = wallets.filter((wallet) =>
    (wallet.customer?.name || wallet.customer?.email || wallet.customerId || '').toLowerCase().includes(query.toLowerCase()));

  return (
    <main className="max-w-5xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Customer loyalty directory</h1>
      <p className="text-slate-600">Showing customers with a saved loyalty wallet.</p>
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search customers" className="w-full rounded border p-2" />
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {visible.length === 0 && <p>No customer wallets found.</p>}
      <ul className="space-y-2">{visible.map((wallet) => (
        <li key={wallet.id} className="rounded border bg-white p-4">
          <Link to={`/customers/${wallet.customerId}`} className="font-semibold text-teal-700">
            {wallet.customer?.name || wallet.customer?.email || wallet.customerId}
          </Link>
          <p className="text-sm text-slate-600">Points: {wallet.pointsBalance}</p>
        </li>
      ))}</ul>
    </main>
  );
}
