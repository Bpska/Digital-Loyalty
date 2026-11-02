import React, { useEffect, useState } from 'react';
import { hotelApi } from '../api/hotelApi';

export default function KycPoliceRegisterPage() {
  const [queue, setQueue] = useState([]);
  const [police, setPolice] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = async () => {
    const [kycResult, policeResult] = await Promise.all([hotelApi.getKycQueue(), hotelApi.getPoliceRegister()]);
    setQueue(Array.isArray(kycResult) ? kycResult : []);
    setPolice(Array.isArray(policeResult) ? policeResult : []);
  };

  useEffect(() => { load().catch((requestError) => setError(requestError?.message || 'Could not load KYC register')); }, []);

  const update = async (id, status) => {
    setBusy(id);
    setError('');
    try {
      await hotelApi.updateKycStatus(id, status, status === 'REUPLOAD_REQUESTED' ? 'Document requires re-upload' : undefined);
      await load();
    } catch (requestError) {
      setError(requestError?.message || 'Could not update KYC status');
    } finally {
      setBusy('');
    }
  };

  return (
    <main className="max-w-5xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Guest KYC and police register</h1>
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      <section>
        <h2 className="text-lg font-semibold">KYC queue</h2>
        {queue.length === 0 && <p className="mt-2">No KYC records.</p>}
        <ul className="mt-3 space-y-2">{queue.map((record) => (
          <li key={record.id} className="rounded border bg-white p-4">
            <div>{record.guestName} · {record.status}</div>
            <div className="mt-2 flex gap-2">
              <button disabled={Boolean(busy)} onClick={() => update(record.id, 'APPROVED')} className="rounded bg-teal-700 px-3 py-2 text-white disabled:opacity-50">Approve</button>
              <button disabled={Boolean(busy)} onClick={() => update(record.id, 'REUPLOAD_REQUESTED')} className="rounded bg-amber-700 px-3 py-2 text-white disabled:opacity-50">Request re-upload</button>
            </div>
          </li>
        ))}</ul>
      </section>
      <section>
        <h2 className="text-lg font-semibold">Police register</h2>
        {police.length === 0 && <p className="mt-2">No register entries.</p>}
        <ul className="mt-3 space-y-2">{police.map((record) => (
          <li key={record.id} className="rounded border bg-white p-4">{record.guestName || record.bookingNumber || record.id}</li>
        ))}</ul>
      </section>
      <p className="text-slate-600">House rules are managed through saved property policies.</p>
    </main>
  );
}
