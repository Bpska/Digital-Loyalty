import React, { useEffect, useState } from 'react';
import { api, apiError } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Select, Input } from '../../components/ui/Input';

const permissions = {
  'leads:read': 'View leads and timelines', 'leads:create': 'Create leads',
  'leads:edit': 'Edit details, interest and stage', 'leads:assign': 'Assign leads to staff',
  'leads:call': 'Record cold calls', 'leads:overview': 'View CEO lead overview',
};
export function LeadPermissions() {
  const [staff, setStaff] = useState([]), [selected, setSelected] = useState('');
  const [grants, setGrants] = useState([]), [reason, setReason] = useState('');
  const [error, setError] = useState(''), [notice, setNotice] = useState(''), [saving, setSaving] = useState(false);
  const load = async () => { const data = await api.get('/admin/leads/access'); setStaff(data.items); };
  useEffect(() => { let active = true; api.get('/admin/leads/access').then(data => { if (active) setStaff(data.items); }).catch(e => { if (active) setError(apiError(e)); }); return () => { active = false; }; }, []);
  async function save(e) {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    try { await api.patch(`/admin/leads/access/${selected}`, { permissions: grants, reason }); await load(); setNotice('Lead permissions saved. They apply to Marketing and CEO views.'); setReason(''); }
    catch (err) { setError(apiError(err)); } finally { setSaving(false); }
  }
  return <section className="panel p-5 space-y-4"><h2 className="font-semibold text-lg">Marketing &amp; CEO lead permissions</h2><p>Select an internal staff account. These permissions control backend access as well as page buttons.</p>
    {error && <p className="master-error" role="alert">{error}</p>}{notice && <p className="master-success" role="status">{notice}</p>}
    <form onSubmit={save} className="space-y-4"><Select label="Internal staff account" required value={selected} onChange={e => { setSelected(e.target.value); setGrants(staff.find(s => s.user.id === e.target.value)?.permissions || []); setNotice(''); }}><option value="">Choose an account</option>{staff.filter(s => s.role !== 'SUPER_ADMIN').map(s => <option key={s.user.id} value={s.user.id}>{s.user.name} ({s.role}){s.isActive ? '' : ' — inactive'}</option>)}</Select>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{Object.entries(permissions).map(([key, text]) => <label className="flex items-center gap-2" key={key}><input disabled={!selected || saving} type="checkbox" checked={grants.includes(key)} onChange={e => setGrants(previous => e.target.checked ? [...new Set([...previous, 'leads:read', key])] : key === 'leads:read' ? [] : previous.filter(p => p !== key))} />{text}</label>)}</div>
      <Input label="Reason for this change" required minLength={3} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} />
      <Button type="submit" disabled={!selected || saving}>Save lead permissions</Button><p className="text-xs text-slate-500">Super administrators retain full access. Clearing all boxes removes lead access. Other account permissions are preserved.</p>
    </form></section>;
}
