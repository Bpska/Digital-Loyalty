import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import { useLocation, useNavigate } from 'react-router-dom';
import { useFormGuard } from '@/shared/hooks/useUnsavedWarning';
import '../components/staffPanelDialog.css';
import React, { useEffect, useState } from 'react';
import { ShieldCheck, UserPlus, Users, Search, Pencil, Trash2, X, Eye, EyeOff, Loader2 } from 'lucide-react';
import { httpClient } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import {
  sanitizePersonNameInput,
  validatePersonName,
  validateEmail,
  validateBasicPhone,
  validateTextLength,
} from '@/shared/utils/validation';

const inputClass = 'staff-panel-input';
const roleLabel = role => role === 'HR' ? 'HR' : (role.charAt(0) + role.slice(1).toLowerCase()).replace(/_/g, ' ');
const responseData = response => response?.data ?? response;

// Making an admin needs a one-time code sent to the owner.
function MakeAdminDialog({ panel, onClose, onDone }) {
  const [sent, setSent] = useState(null);
  const [code, setCode] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const run = async (task) => {
    setWorking(true); setError('');
    try { await task(); } catch (err) { setError(err.message || 'Something went wrong. Please try again.'); }
    finally { setWorking(false); }
  };
  const sendCode = () => run(async () => setSent(responseData(await httpClient.post(`/tenancy/staff-panels/${panel.id}/admin-code`, {}))));
  const confirm = () => run(async () => { await httpClient.post(`/tenancy/staff-panels/${panel.id}/admin`, { challengeId: sent.challengeId, code }); await onDone(); });
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
    <div role="dialog" aria-modal="true" aria-labelledby="make-admin-title" className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
      <h2 id="make-admin-title" className="text-lg font-bold text-slate-900">Make {panel.staffName} an admin?</h2>
      <p className="text-sm text-slate-600">An admin can do almost everything you can, including salaries, business settings and staff logins. They cannot remove you or change another admin.</p>
      {sent && <label className="block text-sm font-semibold text-slate-700">{sent.local ? 'Local testing: enter 123456' : `Enter the 6-digit code sent to ${sent.sentTo}`}
        <input aria-label="Admin approval code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={event => setCode(event.target.value.replace(/\D/g, ''))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-center text-xl tracking-[0.4em]" /></label>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</button>
        {sent && <button type="button" disabled={working} onClick={sendCode} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600">Send again</button>}
        <button type="button" disabled={working || (sent && code.length !== 6)} onClick={sent ? confirm : sendCode} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{working ? 'Please wait…' : sent ? 'Confirm' : 'Send code'}</button>
      </div>
    </div>
  </div>;
}

function PanelForm({ panel, prefill, sections, presets, actions = [], actionDefaults = {}, onClose, onSaved }) {
  const roles = Object.keys(presets);
  const initialRole = panel?.roleTag || (roles.includes(prefill?.roleTag) ? prefill.roleTag : roles[0]);
  const knownIds = sections.flatMap(group => group.items.map(item => item.id));
  const presetItemsFor = (role) => (
    role === 'MANAGER'
      ? [...knownIds.filter(id => id !== 'create-staff-panel'), ...actions.map(action => action.id)]
      : [...(presets[role] || []).filter(id => knownIds.includes(id)), ...(actionDefaults[role] || [])]
  );
  const [form, setForm] = useState({
    panelName: panel?.panelName || `${roleLabel(initialRole)} Panel`,
    staffName: panel?.staffName || prefill?.staffName || '',
    email: panel?.email || '',
    password: '',
    phone: panel?.phone || prefill?.phone || '',
    roleTag: initialRole,
    allowedItems: panel?.allowedItems || presetItemsFor(initialRole),
    // null = not chosen yet, '' = not a staff member.
    staffRecordId: panel?.staffRecordId ?? prefill?.staffRecordId ?? null,
  });
  const [staffRecords, setStaffRecords] = useState([]);
  useEffect(() => {
    httpClient.get('/business/workforce/staff')
      .then(response => { const rows = responseData(response); setStaffRecords(Array.isArray(rows) ? rows.filter(row => row.status !== 'REMOVED') : []); })
      .catch(() => setStaffRecords([]));
  }, []);
  function chooseStaff(id) {
    const record = staffRecords.find(row => row.id === id);
    setForm(current => ({ ...current, staffRecordId: id, staffName: current.staffName || record?.name || '', phone: current.phone || record?.phone || '' }));
  }
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { panelRef: dialog, close: slideOut } = useRightSlideExit(onClose);
  const formGuard = useFormGuard();
  const closeDialog = () => { if (formGuard.mayClose()) slideOut(); };
  useEffect(() => {
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;
    element?.showModal();
    document.body.style.overflow = 'hidden';
    return () => { element?.close(); document.body.style.overflow = previousOverflow; };
  }, []);
  const field = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const toggle = id => field('allowedItems', form.allowedItems.includes(id) ? form.allowedItems.filter(item => item !== id) : [...form.allowedItems, id]);
  function toggleGroup(group) {
    const ids = group.items.map(item => item.id);
    const all = ids.every(id => form.allowedItems.includes(id));
    field('allowedItems', all ? form.allowedItems.filter(id => !ids.includes(id)) : [...new Set([...form.allowedItems, ...ids])]);
  }
  function preset(role) {
    setForm(current => ({ ...current, roleTag: role, panelName: `${roleLabel(role)} Panel`, allowedItems: presetItemsFor(role) }));
  }
  const hasEmptyPreset = (presets[form.roleTag] || []).length === 0 && form.roleTag !== 'MANAGER';
  async function save(event) {
    event.preventDefault(); if (saving) return;
    const staffErr = validatePersonName(form.staffName, 'Staff name', { min: 2, max: 160 });
    if (staffErr) { setError(staffErr); return; }
    const panelErr = validateTextLength(form.panelName, 'Panel name', { required: true, min: 2, max: 120 });
    if (panelErr) { setError(panelErr); return; }
    const emailErr = validateEmail(form.email, 'Login email', { required: true });
    if (emailErr) { setError(emailErr); return; }
    if (!panel && (!form.password || form.password.length < 8)) {
      setError('Password must be at least 8 characters.'); return;
    }
    if (form.phone?.trim()) {
      const phoneErr = validateBasicPhone(form.phone, 'Phone number', { required: false, allowCountryPrefix: true });
      if (phoneErr) { setError(phoneErr); return; }
    }
    if (!form.allowedItems.length) {
      setError(
        form.roleTag === 'CHEF'
          ? 'No dedicated Hotel Kitchen module is configured in this panel. Assign approved operational features below before saving, or request module approval.'
          : 'Select at least one operational feature or section below for this staff account before saving.',
      );
      return;
    }
    if (staffRecords.length && form.staffRecordId === null) { setError('Choose whose login this is.'); return; }
    setSaving(true); setError('');
    try {
      const allowedItems = actions.length ? [...new Set([...form.allowedItems, 'act-set'])] : form.allowedItems;
      const payload = { ...form, allowedItems, panelName: form.panelName.trim(), staffName: form.staffName.trim(), email: form.email.trim().toLowerCase(), phone: form.phone.trim() };
      if (!payload.password) delete payload.password;
      if (payload.staffRecordId === null) delete payload.staffRecordId;
      if (panel) await httpClient.patch(`/tenancy/staff-panels/${panel.id}`, payload);
      else await httpClient.post('/tenancy/staff-panels', payload);
      await onSaved();
    } catch (err) { setError(err.message || 'Unable to save the staff panel. Please try again.'); setSaving(false); }
  }
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); if (!saving) closeDialog(); }} aria-labelledby="staff-panel-form-title" className="staff-panel-dialog">
    <form onSubmit={save} onChange={formGuard.onChange} className="staff-panel-form">
      <header className="staff-panel-header">
        <div className="flex min-w-0 items-center gap-3"><span className="staff-panel-heading-icon"><ShieldCheck className="h-5 w-5" /></span><div><h2 id="staff-panel-form-title">{panel ? 'Edit staff panel' : 'Create staff panel'}</h2><p>Set a personal login and choose the features this staff member can use.</p></div></div>
        <button type="button" disabled={saving} onClick={closeDialog} aria-label="Close staff panel form" className="staff-panel-close"><X className="h-5 w-5" /></button>
      </header>
      <div className="staff-panel-body">
        <fieldset disabled={saving} className="space-y-5">
          <div className="staff-panel-roles"><span>Start with a role</span>{roles.filter(role => role !== 'KITCHEN').map(role => <button key={role} type="button" aria-pressed={form.roleTag === role} onClick={() => preset(role)}>{roleLabel(role)}</button>)}</div>
          <div className="grid gap-4 sm:grid-cols-2 staff-panel-details">
            {staffRecords.length > 0 && <label>Whose login is this?<select aria-label="Staff record" value={form.staffRecordId ?? '__choose'} onChange={event => chooseStaff(event.target.value)} className={inputClass}><option value="__choose" disabled>Choose a staff member</option>{staffRecords.map(row => <option key={row.id} value={row.id}>{row.name}{row.role ? ` (${row.role})` : ''}</option>)}<option value="">Not a staff member (shared counter or device)</option></select><span className="staff-panel-hint">Removing that person from Staff also closes this login.</span></label>}
            <label>Staff name<input aria-label="Staff name" required minLength={2} maxLength={160} autoFocus value={form.staffName} onChange={event => field('staffName', sanitizePersonNameInput(event.target.value, 160))} className={inputClass} /></label>
            <label>Panel name<input aria-label="Panel name" required minLength={2} maxLength={120} value={form.panelName} onChange={event => field('panelName', event.target.value)} placeholder="e.g. Front Desk Panel" className={inputClass} /></label>
            <label>Login email<input aria-label="Login email" type="email" autoComplete="off" required maxLength={320} value={form.email} onChange={event => field('email', event.target.value)} className={inputClass} /></label>
            <label>{panel ? 'New password (optional)' : 'Login password'}<div className="relative"><input aria-label="Login password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required={!panel} minLength={8} maxLength={128} value={form.password} onChange={event => field('password', event.target.value)} className={`${inputClass} pr-12`} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="staff-panel-password-toggle">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div><span className="staff-panel-hint">At least 8 characters.{panel ? ' Leave blank to keep the current password.' : ''}</span></label>
            <label>Phone (optional)<input aria-label="Staff phone" type="tel" maxLength={20} value={form.phone} onChange={event => field('phone', event.target.value)} className={inputClass} /></label>
            <label>Role<select aria-label="Staff role" value={form.roleTag} onChange={event => { const nextRole = event.target.value; if (!panel) preset(nextRole); else field('roleTag', nextRole); }} className={inputClass}>{roles.map(role => <option key={role} value={role}>{roleLabel(role)}</option>)}</select></label>
          </div>
          {hasEmptyPreset && !form.allowedItems.length && (
            <div role="note" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
              {form.roleTag === 'CHEF'
                ? 'The Hotel Chef role has no default kitchen features assigned in this business panel (no standalone kitchen/KDS module exists for Hotel). Select explicit permitted operational features below to create this login.'
                : 'General Staff accounts do not include default features. Select the specific operational responsibilities this staff member should access below before saving.'}
            </div>
          )}
          <section aria-label="Allowed staff features">
            <div className="staff-panel-access-heading"><div><h3>Allowed sections &amp; features</h3><p>Select a whole section or choose individual subsections.</p></div><span className="staff-panel-count">{form.allowedItems.filter(id => knownIds.includes(id)).length} selected</span></div>
            <div className="grid items-start gap-3 sm:grid-cols-2">{sections.map(group => {
              const selected = group.items.filter(item => form.allowedItems.includes(item.id)).length;
              return <section key={group.id} className="staff-panel-feature-group">
                <label className="staff-panel-group-heading"><input type="checkbox" aria-label={`Allow all ${group.label}`} checked={selected === group.items.length} ref={element => { if (element) element.indeterminate = selected > 0 && selected < group.items.length; }} onChange={() => toggleGroup(group)} /><span>{group.label}</span><span className="staff-panel-group-count">{selected}/{group.items.length}</span></label>
                <div className="space-y-0.5 p-2">{group.items.map(item => <label key={item.id} className="staff-panel-feature" data-selected={form.allowedItems.includes(item.id)}><input type="checkbox" aria-label={`Allow ${item.label}`} checked={form.allowedItems.includes(item.id)} onChange={() => toggle(item.id)} /><span className="min-w-0"><span className="staff-panel-feature-title">{item.label}</span><span className="staff-panel-feature-description">{item.description}</span></span></label>)}</div>
              </section>;
            })}</div>
          </section>
          {actions.length > 0 && (
            <section aria-label="Allowed staff actions">
              <div className="staff-panel-access-heading"><div><h3>Allowed actions</h3><p>What this person may do inside those screens.</p></div></div>
              <div className="staff-panel-feature-group"><div className="space-y-0.5 p-2">{actions.map(action => <label key={action.id} className="staff-panel-feature" data-selected={form.allowedItems.includes(action.id)}><input type="checkbox" aria-label={`Allow ${action.label}`} checked={form.allowedItems.includes(action.id)} onChange={() => toggle(action.id)} /><span className="min-w-0"><span className="staff-panel-feature-title">{action.label}</span><span className="staff-panel-feature-description">{action.description}</span></span></label>)}</div></div>
            </section>
          )}
        </fieldset>
      </div>
      <footer className="staff-panel-actions">
        {error && <p role="alert" className="staff-panel-error">{error}</p>}
        <div className="flex items-center justify-end gap-2.5"><button type="button" disabled={saving} onClick={closeDialog} className="staff-panel-cancel">Cancel</button><button type="submit" disabled={saving} className="staff-panel-submit">{saving && <Loader2 className="h-4 w-4 animate-spin" />}{saving ? 'Saving...' : panel ? 'Save changes' : 'Create staff login'}</button></div>
      </footer>
    </form>
  </dialog>;
}

export default function CreateStaffPanelPage() {
  const user = useAuthStore(state => state.user);
  const businessId = user?.businessId || user?.business?.id;
  const [panels, setPanels] = useState([]);
  const [sections, setSections] = useState([]);
  const [presets, setPresets] = useState({});
  const [actionConfig, setActionConfig] = useState({ actions: [], actionDefaults: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(null);
  const isOwner = useAuthStore(state => state.user?.membershipRole === 'OWNER');
  const [adminFor, setAdminFor] = useState(null);
  async function load() {
    const [list, options] = await Promise.all([httpClient.get('/tenancy/staff-panels'), httpClient.get('/tenancy/staff-panels/options')]);
    const rows = responseData(list), config = responseData(options);
    if (!Array.isArray(rows) || !Array.isArray(config?.sections)) throw new Error('Unable to load staff panels. Please try again.');
    setPanels(rows); setSections(config.sections); setPresets(config.presets || {});
    setActionConfig({ actions: config.actions || [], actionDefaults: config.actionDefaults || {} });
  }
  useEffect(() => {
    localStorage.removeItem('heylane_staff_panels');
    localStorage.removeItem('heylane_active_staff_panel');
    setPanels([]); setLoading(true); setError('');
    load().catch(err => setError(err.message || 'Unable to load staff panels.')).finally(() => setLoading(false));
  }, [businessId]);
  // "Give login" on a staff record opens this form with their details filled in.
  const location = useLocation();
  const navigate = useNavigate();
  const newLogin = location.state?.newLogin;
  useEffect(() => {
    if (!newLogin || loading || !sections.length) return;
    setForm(newLogin);
    navigate(location.pathname, { replace: true, state: null });
  }, [newLogin, loading, sections.length]);
  async function removeAdmin(panel) {
    if (!window.confirm(`Remove admin access from ${panel.staffName}? They go back to their earlier staff access.`)) return;
    setBusy(panel.id); setError('');
    try { await httpClient.delete(`/tenancy/staff-panels/${panel.id}/admin`); await load(); setNotice('Admin access removed.'); }
    catch (err) { setError(err.message || 'Unable to remove admin access.'); }
    finally { setBusy(null); }
  }
  async function remove(panel) {
    if (!window.confirm(`Remove ${panel.staffName}'s login access? They will no longer be able to sign in to this business.`)) return;
    setBusy(panel.id); setError('');
    try { await httpClient.delete(`/tenancy/staff-panels/${panel.id}`); await load(); setNotice('Staff login access removed.'); }
    catch (err) { setError(err.message || 'Unable to remove this staff panel.'); }
    finally { setBusy(null); }
  }
  const visible = panels.filter(panel => `${panel.panelName} ${panel.staffName} ${panel.email}`.toLowerCase().includes(search.toLowerCase()));
  const itemLabels = Object.fromEntries([...sections.flatMap(group => group.items), ...actionConfig.actions].map(item => [item.id, item.label]));
  return <div className="staff-panels-page w-full space-y-6 pb-12">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-2xl font-bold text-slate-900">Staff Login Panels</h1><p className="mt-2 text-sm text-slate-500">Create personal staff logins and choose exactly what each person can access.</p></div><button type="button" disabled={loading || !sections.length} onClick={() => setForm({})} className="staff-panels-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-50"><UserPlus className="h-4 w-4" />Create staff panel</button></div>
    {error && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}<button type="button" onClick={() => { setLoading(true); load().then(() => setError('')).catch(err => setError(err.message)).finally(() => setLoading(false)); }} className="ml-3 font-bold underline">Retry</button></div>}
    {notice && <div role="status" className="flex items-center justify-between rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss notification"><X className="h-4 w-4" /></button></div>}
    <div className="grid gap-3 sm:grid-cols-3">{[['Staff panels', panels.length], ['Available sections', sections.length], ['Assigned features', new Set(panels.flatMap(panel => panel.allowedItems).filter(id => !id.startsWith('act-'))).size]].map(([label, count]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{count}</p></div>)}</div>
    <div className="relative"><Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-400" /><input aria-label="Search staff panels" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search staff name, panel or email..." className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm" /></div>
    {loading ? <div role="status" className="flex justify-center gap-2 py-12 text-slate-500"><Loader2 className="h-5 w-5 animate-spin" />Loading staff panels...</div> : !visible.length ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center"><Users className="mx-auto h-10 w-10 text-slate-300" /><h2 className="mt-4 font-semibold text-slate-800">{panels.length ? 'No matching staff panels' : 'No staff panels yet'}</h2><p className="mt-2 text-sm text-slate-500">{panels.length ? 'Try a different search.' : 'Create a staff login and assign the features this person needs.'}</p></div> : <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">{visible.map(panel => <article key={panel.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start gap-3"><div className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><ShieldCheck className="h-5 w-5" /></div><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{roleLabel(panel.roleTag)}</p><h2 className="mt-1 break-words text-lg font-bold text-slate-900">{panel.panelName}</h2></div></div><div className="my-5 space-y-1 text-sm"><p className="font-semibold text-slate-800">{panel.staffName}</p><p className="break-all text-slate-500">{panel.email}</p>{panel.phone && <p className="text-slate-500">{panel.phone}</p>}{panel.staffRecordId === null && <p className="font-semibold text-amber-700">Not linked to a staff record. Use Edit access to choose.</p>}</div><p className="mb-2 text-xs font-semibold text-slate-400">Assigned features ({panel.allowedItems.filter(id => id !== 'act-set').length})</p><div className="mb-5 flex flex-wrap gap-1.5">{panel.allowedItems.filter(id => id !== 'act-set').map(id => <span key={id} className="rounded-full bg-slate-50 px-2.5 py-1 text-xs text-slate-600">{itemLabels[id] || id}</span>)}</div><div className="mt-auto space-y-2 border-t border-slate-100 pt-4">{panel.membershipRole === 'ADMIN' && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">Admin: has full access</p>}{isOwner && (panel.membershipRole === 'ADMIN' ? <button type="button" disabled={busy === panel.id} onClick={() => removeAdmin(panel)} className="w-full rounded-xl border border-amber-300 px-3 py-2.5 text-sm font-semibold text-amber-900">Remove admin</button> : <button type="button" onClick={() => setAdminFor(panel)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700">Make admin</button>)}{(isOwner || panel.membershipRole !== 'ADMIN') && <div className="flex gap-2"><button type="button" disabled={busy === panel.id} onClick={() => setForm(panel)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700"><Pencil className="h-4 w-4" />Edit access</button><button type="button" disabled={busy === panel.id} onClick={() => remove(panel)} aria-label={`Remove ${panel.staffName} staff login`} className="rounded-xl border border-red-100 p-3 text-red-600 hover:bg-red-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></div>}</div></article>)}</div>}
    {adminFor && <MakeAdminDialog panel={adminFor} onClose={() => setAdminFor(null)} onDone={async () => { setAdminFor(null); await load(); setNotice('Admin access given. They need to sign in again.'); }} />}
    {form && <PanelForm panel={form.id ? form : null} prefill={form.id ? null : form} sections={sections} presets={presets} actions={actionConfig.actions} actionDefaults={actionConfig.actionDefaults} onClose={() => setForm(null)} onSaved={async () => { await load(); setForm(null); setNotice(form.id ? 'Staff access updated.' : 'Staff login created. They can now sign in with their email and password.'); }} />}
  </div>;
}
