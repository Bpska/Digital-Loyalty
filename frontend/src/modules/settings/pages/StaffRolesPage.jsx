import React, { useEffect, useState } from 'react';
import { UserPlus, Users } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { settingsApi } from '../api/settingsApi';

const ROLE_LABELS = {
  OWNER: 'Owner',
  ADMIN: 'Administrator',
  MANAGER: 'Manager',
  CASHIER: 'Cashier',
  KITCHEN: 'Kitchen',
  STAFF: 'Staff',
};
const EMPTY_FORM = { name: '', email: '', phone: '', role: 'STAFF', password: '' };
const inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';

export default function StaffRolesPage({ startAdding = false }) {
  const business = useAuthStore((state) => state.user?.business);
  const userId = useAuthStore((state) => state.user?.id);
  const canManage = business?.role === 'OWNER' || business?.role === 'ADMIN';
  const roles = Object.keys(ROLE_LABELS).filter((role) =>
    role !== 'OWNER' && (role !== 'ADMIN' || business?.role === 'OWNER'),
  );
  const [staff, setStaff] = useState({ members: [], invites: [] });
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [showForm, setShowForm] = useState(startAdding);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!business?.id || !canManage) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    settingsApi.getStaff()
      .then((data) => { if (active) setStaff(data); })
      .catch((err) => { if (active) setError(err.message || 'Could not load staff.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [business?.id, canManage]);

  const updateField = ({ target }) => setForm((previous) => ({ ...previous, [target.name]: target.value }));

  const addStaff = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const phone = form.phone.trim().replace(/[\s()-]/g, '');
      const saved = await settingsApi.inviteStaff({
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        ...(phone && { phone: /^\d{10}$/.test(phone) ? `+91${phone}` : phone }),
        ...(form.password && { password: form.password }),
      });
      setStaff((previous) => ({
        ...previous,
        members: [...previous.members.filter((member) => member.id !== saved.id), saved],
      }));
      setForm({ ...EMPTY_FORM });
      setShowForm(false);
      setNotice(`${saved.name} can sign in with their work email and account password.`);
    } catch (err) {
      setError(err.message || 'Could not save staff access.');
    } finally {
      setSaving(false);
    }
  };

  const changeAccess = async (member, role) => {
    if (!role && !window.confirm(`Remove ${member.name} from ${business.name}?`)) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (role) await settingsApi.updateStaffRole(member.id, role);
      else await settingsApi.removeStaff(member.id);
      setStaff((previous) => ({
        ...previous,
        members: role
          ? previous.members.map((item) => item.id === member.id ? { ...item, role } : item)
          : previous.members.filter((item) => item.id !== member.id),
      }));
    } catch (err) {
      setError(err.message || 'Could not update staff access.');
    } finally {
      setSaving(false);
    }
  };

  if (!canManage) {
    return <p className="m-6 rounded-xl border bg-white p-5 text-sm">Staff accounts can be managed by an owner or administrator.</p>;
  }

  const filter = search.trim().toLowerCase();
  const members = staff.members.filter((member) =>
    [member.name, member.email, ROLE_LABELS[member.role]].some((value) => value?.toLowerCase().includes(filter)),
  );

  return (
    <section className="mx-auto max-w-6xl space-y-5 p-4 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900"><Users size={24} /> Staff accounts</h1>
          <p className="mt-1 text-sm text-slate-600">{business.name}</p>
        </div>
        <button type="button" disabled={loading || saving} onClick={() => {
          setForm({ ...EMPTY_FORM });
          setError('');
          setShowForm(!showForm);
        }} className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">
          <UserPlus size={16} /> {showForm ? 'Close form' : 'Add staff'}
        </button>
      </header>
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-800">{notice}</p>}
      {showForm && (
        <form onSubmit={addStaff} className="space-y-4 rounded-xl border bg-white p-5">
          <h2 className="font-semibold">Grant business access</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium"><span>Full name</span>
              <input name="name" required minLength={2} maxLength={160} value={form.name} onChange={updateField} className={inputClass} />
            </label>
            <label className="space-y-1 text-sm font-medium"><span>Work email</span>
              <input name="email" type="email" required value={form.email} onChange={updateField} className={inputClass} />
            </label>
            <label className="space-y-1 text-sm font-medium"><span>Phone (optional)</span>
              <input name="phone" type="tel" placeholder="+91…" value={form.phone} onChange={updateField} className={inputClass} />
            </label>
            <label className="space-y-1 text-sm font-medium"><span>Role</span>
              <select name="role" value={form.role} onChange={updateField} className={inputClass}>
                {roles.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium"><span>Initial password</span>
              <input name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" value={form.password} onChange={updateField} className={inputClass} />
              <span className="block text-xs font-normal text-slate-500">Use at least 8 characters for a new account. Existing accounts keep their password.</span>
            </label>
          </div>
          <button type="submit" disabled={loading || saving} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {saving ? 'Saving…' : 'Save staff access'}
          </button>
        </form>
      )}
      <div className="space-y-3 rounded-xl border bg-white p-5">
        <input type="search" aria-label="Search staff" placeholder="Search by name, email, or role" value={search} onChange={(event) => setSearch(event.target.value)} className={inputClass} />
        {loading ? <p role="status" className="text-sm text-slate-600">Loading staff…</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-slate-600">
                <tr><th scope="col" className="py-2">Staff member</th><th scope="col">Role</th><th scope="col">Sign-in status</th><th scope="col">Actions</th></tr>
              </thead>
              <tbody className="divide-y">
                {members.map((member) => {
                  const editable = member.userId !== userId && roles.includes(member.role);
                  return (
                    <tr key={member.id}>
                      <td className="py-3 pr-4"><div className="font-semibold">{member.name}</div><div className="text-slate-600">{member.email}</div></td>
                      <td className="pr-4">{editable ? (
                        <select aria-label={`Role for ${member.name}`} className={inputClass} value={member.role} disabled={saving} onChange={(event) => changeAccess(member, event.target.value)}>
                          {roles.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
                        </select>
                      ) : ROLE_LABELS[member.role]}</td>
                      <td className="pr-4">{member.isActive ? (member.hasPassword ? 'Active' : 'Password needed') : 'Inactive'}</td>
                      <td>{editable && (
                        <div className="flex flex-wrap gap-2">
                          {!member.hasPassword && (
                            <button type="button" className="font-semibold text-teal-700" onClick={() => {
                              setForm({ ...EMPTY_FORM, name: member.name, email: member.email, phone: member.phone || '', role: member.role });
                              setShowForm(true);
                            }}>Set initial password</button>
                          )}
                          <button type="button" disabled={saving} onClick={() => changeAccess(member)} className="font-semibold text-rose-700">Remove</button>
                        </div>
                      )}</td>
                    </tr>
                  );
                })}
                {staff.invites.filter((invite) => invite.email?.toLowerCase().includes(filter)).map((invite) => (
                  <tr key={invite.id}><td className="py-3">{invite.email}</td><td>{ROLE_LABELS[invite.role]}</td><td>Pending invite</td><td /></tr>
                ))}
              </tbody>
            </table>
            {!members.length && !staff.invites.length && <p className="py-3 text-sm text-slate-600">No matching staff accounts.</p>}
          </div>
        )}
      </div>
    </section>
  );
}
