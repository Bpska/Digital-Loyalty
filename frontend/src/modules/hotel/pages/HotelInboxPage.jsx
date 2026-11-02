import React, { useEffect, useState } from 'react';
import { hotelApi } from '../api/hotelApi';

export default function HotelInboxPage() {
  const [threads, setThreads] = useState([]);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const load = async () => {
    const result = await hotelApi.getInboxThreads();
    const list = Array.isArray(result) ? result : [];
    setThreads(list);
    setSelected((previous) => list.find((thread) => thread.id === previous) ? previous : list[0]?.id ?? null);
  };

  useEffect(() => {
    load().catch((requestError) => setError(requestError?.message || 'Could not load inbox'));
  }, []);

  const send = async (event) => {
    event.preventDefault();
    if (!selected || !message.trim()) return;
    setSending(true);
    setError('');
    try {
      await hotelApi.sendInboxMessage({ threadId: selected, message: message.trim(), isAutoReply: false });
      setMessage('');
      await load();
    } catch (requestError) {
      setError(requestError?.message || 'Could not send message');
    } finally {
      setSending(false);
    }
  };

  const active = threads.find((thread) => thread.id === selected);
  return (
    <main className="grid min-h-screen gap-4 p-6 lg:grid-cols-[18rem_1fr]">
      <aside className="rounded border bg-white p-4">
        <h1 className="text-xl font-bold">Hotel inbox</h1>
        {threads.length === 0 && <p className="mt-4 text-slate-600">No guest threads.</p>}
        <ul className="mt-4 space-y-2">{threads.map((thread) => (
          <li key={thread.id}><button onClick={() => setSelected(thread.id)}
            className="w-full rounded border p-3 text-left">{thread.guestName || thread.bookingId || thread.id}</button></li>
        ))}</ul>
      </aside>
      <section className="rounded border bg-white p-4">
        {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
        {!active && <p>Select a thread to see messages.</p>}
        {active && <>
          <h2 className="font-semibold">{active.guestName || 'Guest thread'}</h2>
          <ul className="mt-4 space-y-2">{(active.messages || []).map((entry) => (
            <li key={entry.id} className="rounded bg-slate-50 p-3">{entry.message || entry.text}</li>
          ))}</ul>
          <form onSubmit={send} className="mt-6 flex gap-2">
            <input value={message} onChange={(event) => setMessage(event.target.value)}
              placeholder="Message" className="flex-1 rounded border p-2" />
            <button disabled={sending || !message.trim()} className="rounded bg-teal-700 px-4 py-2 text-white disabled:opacity-50">Send</button>
          </form>
        </>}
      </section>
    </main>
  );
}
