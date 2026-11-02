import React, { useEffect, useState } from 'react';
import { settingsApi } from '@/modules/settings/api/settingsApi';

export default function StaffRolesPage() {
  const [staff, setStaff] = useState([]);
  const [invites, setInvites] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'STAFF' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const result = await settingsApi.getStaff();
    const data = result?.data ?? result;
    setStaff(Array.isArray(data?.members) ? data.members : []);
    setInvites(Array.isArray(data?.invites) ? data.invites : []);
  };

  useEffect(() => {
    load().catch((requestError) => setError(requestError?.message || 'Could not load staff'));
  }, []);

  const invite = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await settingsApi.inviteStaff(form);
      await load();
      setForm({ name: '', email: '', phone: '', role: 'STAFF' });
    } catch (requestError) {
      setError(requestError?.message || 'Could not invite staff');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="max-w-5xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Staff directory</h1>
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      <form onSubmit={invite} className="grid gap-3 rounded border bg-white p-4 sm:grid-cols-2">
        <input required placeholder="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="rounded border p-2" />
        <input required type="email" placeholder="Email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="rounded border p-2" />
        <input placeholder="Phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="rounded border p-2" />
        <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} className="rounded border p-2">
          {['ADMIN', 'MANAGER', 'STAFF', 'CASHIER', 'KITCHEN'].map((role) => <option key={role} value={role}>{role}</option>)}
        </select>
        <button disabled={saving} className="rounded bg-teal-700 px-4 py-2 text-white disabled:opacity-50">Invite staff</button>
      </form>
      <section>
        <h2 className="text-lg font-semibold">Members</h2>
        {staff.length === 0 && <p className="mt-2">No staff members.</p>}
        <ul className="mt-3 space-y-2">{staff.map((member) => (
          <li key={member.id} className="rounded border bg-white p-3">{member.name || member.email} · {member.role} · {member.isActive ? 'Active' : 'Inactive'}</li>
        ))}</ul>
      </section>
      <section>
        <h2 className="text-lg font-semibold">Pending invitations</h2>
        {invites.length === 0 && <p className="mt-2">No pending invitations.</p>}
        <ul className="mt-3 space-y-2">{invites.map((entry) => (
          <li key={entry.id} className="rounded border bg-white p-3">{entry.email} · {entry.role} · {entry.status}</li>
        ))}</ul>
      </section>
      <p className="text-sm text-slate-600">Permission matrix editing is unavailable until a roles API is connected.</p>
    </main>
  );
}
