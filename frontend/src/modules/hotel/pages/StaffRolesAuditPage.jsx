import React, { useEffect, useState } from 'react';
import { settingsApi } from '@/modules/settings/api/settingsApi';
import { useAuthStore } from '@/shared/store/authStore';
import HotelNavHeader from '../components/HotelNavHeader';

export default function StaffRolesAuditPage() {
  const { user } = useAuthStore();
  const businessId = user?.business?.id || user?.businessId || user?.memberships?.[0]?.businessId;
  return <HotelStaffDirectory key={`${user?.id}:${businessId}`} />;
}

function HotelStaffDirectory() {
  const [staff, setStaff] = useState([]);
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'STAFF' });
  const [query, setQuery] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await settingsApi.getStaff();
      setStaff(result?.members || []);
      setInvites(result?.invites || []);
    } catch (err) {
      setStaff([]);
      setInvites([]);
      setError(err.message || 'Unable to load staff. Please retry.');
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await settingsApi.inviteStaff({ ...form, name: form.name.trim(), email: form.email.trim(), phone: form.phone || undefined });
      setForm({ name: '', email: '', phone: '', role: 'STAFF' });
      await load();
    } catch (err) { setError(err.message || 'Unable to save staff.'); }
    finally { setSaving(false); }
  };
  const remove = async (member) => {
    if (!window.confirm(`Remove ${member.name || member.email} from this business?`)) return;
    try { await settingsApi.removeStaff(member.id); await load(); }
    catch (err) { setError(err.message || 'Unable to remove staff.'); }
  };
  const records = [...staff, ...invites.map(invite => ({ ...invite, pending: true }))]
    .filter(member => `${member.name || ''} ${member.email || ''} ${member.role || ''}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-5 pb-10">
      <HotelNavHeader title="Hotel Staff & Roles" subtitle="Manage staff members and their saved business roles." />
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-slate-900">Staff directory</h2>
          <button type="button" onClick={load} className="text-sm font-semibold text-emerald-700">Refresh</button>
        </div>
        <input aria-label="Search staff" placeholder="Search by name, email, or role" value={query} onChange={event => setQuery(event.target.value)} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
        {loading ? <p className="text-sm text-slate-500">Loading staff...</p> : records.length === 0 ? <p className="text-sm text-slate-500">No staff records found.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-left text-sm">
            <thead><tr className="border-b text-slate-500">{['Name', 'Email', 'Role', 'Status', 'Actions'].map(label => <th key={label} className="p-3">{label}</th>)}</tr></thead>
            <tbody>{records.map(member => <tr key={member.id} className="border-b border-slate-100">
              <td className="p-3">{member.name || '—'}</td><td className="p-3">{member.email}</td><td className="p-3">{member.role}</td>
              <td className="p-3">{member.pending ? 'Invited' : member.isActive ? 'Active' : 'Inactive'}</td>
              <td className="p-3">{!member.pending && member.role !== 'OWNER' && <button type="button" onClick={() => remove(member)} className="text-red-700">Remove</button>}</td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>
      <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="font-bold text-slate-900">Add staff member</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {['name', 'email', 'phone'].map(field => <label key={field} className="text-sm font-medium capitalize text-slate-700">{field}
            <input type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'} required={field !== 'phone'} value={form[field]} onChange={event => setForm(previous => ({ ...previous, [field]: event.target.value }))} className="mt-1 block w-full rounded-lg border border-slate-300 p-2" />
          </label>)}
          <label className="text-sm font-medium text-slate-700">Role<select value={form.role} onChange={event => setForm(previous => ({ ...previous, role: event.target.value }))} className="mt-1 block w-full rounded-lg border border-slate-300 p-2">
            {['STAFF', 'MANAGER', 'RECEPTIONIST', 'HOUSEKEEPING', 'CONCIERGE', 'MAINTENANCE', 'CASHIER', 'CHEF', 'ACCOUNTANT', 'ADMIN'].map(role => <option key={role}>{role}</option>)}
          </select></label>
        </div>
        <button disabled={saving} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving...' : 'Add staff member'}</button>
      </form>
    </div>
  );
}
