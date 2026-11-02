import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { customersApi } from '@/modules/customers/api/customersApi';

export default function LoyaltyDirectoryPage() {
  const [wallets, setWallets] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    customersApi.getLoyaltyWallets()
      .then((result) => setWallets(Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : []))
      .catch((requestError) => setError(requestError?.message || 'Could not load loyalty wallets'));
  }, []);

  return (
    <main className="max-w-5xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Loyalty wallets</h1>
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {wallets.length === 0 && <p>No loyalty wallets found.</p>}
      <ul className="space-y-2">{wallets.map((wallet) => (
        <li key={wallet.id} className="rounded border bg-white p-4">
          <Link to={`/customers/${wallet.customerId}`} className="font-semibold text-teal-700">
            {wallet.customer?.name || wallet.customer?.email || wallet.customerId}
          </Link>
          <p>Balance: {wallet.pointsBalance} points</p>
          <p className="text-sm text-slate-600">Earned: {wallet.lifetimeEarned} · Redeemed: {wallet.lifetimeRedeemed}</p>
        </li>
      ))}</ul>
    </main>
  );
}
