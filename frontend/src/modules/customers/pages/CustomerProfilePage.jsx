import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { customersApi } from '@/modules/customers/api/customersApi';

export default function CustomerProfilePage() {
  const { id } = useParams();
  const [wallet, setWallet] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    customersApi.getLoyaltyWallets()
      .then((result) => {
        const list = Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : [];
        setWallet(list.find((entry) => entry.customerId === id) || null);
      })
      .catch((requestError) => setError(requestError?.message || 'Could not load customer'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <main className="max-w-3xl space-y-4 p-6">
      <Link to="/customers" className="text-teal-700">Back to directory</Link>
      <h1 className="text-2xl font-bold">Customer profile</h1>
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {loading && <p>Loading customer…</p>}
      {!loading && !wallet && <p>No saved loyalty wallet exists for this customer.</p>}
      {wallet && <dl className="space-y-3 rounded border bg-white p-5">
        {[['Name', wallet.customer?.name], ['Email', wallet.customer?.email], ['Phone', wallet.customer?.phone],
          ['Points balance', wallet.pointsBalance], ['Lifetime earned', wallet.lifetimeEarned], ['Lifetime redeemed', wallet.lifetimeRedeemed]]
          .map(([label, value]) => <div key={label}><dt className="text-sm text-slate-500">{label}</dt><dd>{value ?? 'Unavailable'}</dd></div>)}
      </dl>}
    </main>
  );
}
