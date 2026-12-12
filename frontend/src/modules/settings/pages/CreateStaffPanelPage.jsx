import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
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
const roleLabel = role => role.charAt(0) + role.slice(1).toLowerCase();
const responseData = response => response?.data ?? response;

function PanelForm({ panel, sections, presets, onClose, onSaved }) {
  const roles = Object.keys(presets);
  const initialRole = panel?.roleTag || roles[0];
  const knownIds = sections.flatMap(group => group.items.map(item => item.id));
  const presetItemsFor = (role) => (
    role === 'MANAGER'
      ? knownIds.filter(id => id !== 'create-staff-panel')
      : (presets[role] || []).filter(id => knownIds.includes(id))
  );
  const [form, setForm] = useState({
    panelName: panel?.panelName || `${roleLabel(initialRole)} Panel`,
    staffName: panel?.staffName || '',
    email: panel?.email || '',
    password: '',
    phone: panel?.phone || '',
    roleTag: initialRole,
    allowedItems: panel?.allowedItems || presetItemsFor(initialRole),
  });
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { panelRef: dialog, close: closeDialog } = useRightSlideExit(onClose);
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
    setSaving(true); setError('');
    try {
      const payload = { ...form, panelName: form.panelName.trim(), staffName: form.staffName.trim(), email: form.email.trim().toLowerCase(), phone: form.phone.trim() };
      if (!payload.password) delete payload.password;
      if (panel) await httpClient.patch(`/tenancy/staff-panels/${panel.id}`, payload);
      else await httpClient.post('/tenancy/staff-panels', payload);
      await onSaved();
    } catch (err) { setError(err.message || 'Unable to save the staff panel. Please try again.'); setSaving(false); }
  }
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); if (!saving) closeDialog(); }} aria-labelledby="staff-panel-form-title" className="staff-panel-dialog">
    <form onSubmit={save} className="staff-panel-form">
      <header className="staff-panel-header">
        <div className="flex min-w-0 items-center gap-3"><span className="staff-panel-heading-icon"><ShieldCheck className="h-5 w-5" /></span><div><h2 id="staff-panel-form-title">{panel ? 'Edit staff panel' : 'Create staff panel'}</h2><p>Set a personal login and choose the features this staff member can use.</p></div></div>
        <button type="button" disabled={saving} onClick={closeDialog} aria-label="Close staff panel form" className="staff-panel-close"><X className="h-5 w-5" /></button>
      </header>
      <div className="staff-panel-body">
        <fieldset disabled={saving} className="space-y-5">
          <div className="staff-panel-roles"><span>Start with a role</span>{roles.filter(role => role !== 'KITCHEN').map(role => <button key={role} type="button" aria-pressed={form.roleTag === role} onClick={() => preset(role)}>{roleLabel(role)}</button>)}</div>
          <div className="grid gap-4 sm:grid-cols-2 staff-panel-details">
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
            <div className="staff-panel-access-heading"><div><h3>Allowed sections &amp; features</h3><p>Select a whole section or choose individual subsections.</p></div><span className="staff-panel-count">{form.allowedItems.length} selected</span></div>
            <div className="grid items-start gap-3 sm:grid-cols-2">{sections.map(group => {
              const selected = group.items.filter(item => form.allowedItems.includes(item.id)).length;
              return <section key={group.id} className="staff-panel-feature-group">
                <label className="staff-panel-group-heading"><input type="checkbox" aria-label={`Allow all ${group.label}`} checked={selected === group.items.length} ref={element => { if (element) element.indeterminate = selected > 0 && selected < group.items.length; }} onChange={() => toggleGroup(group)} /><span>{group.label}</span><span className="staff-panel-group-count">{selected}/{group.items.length}</span></label>
                <div className="space-y-0.5 p-2">{group.items.map(item => <label key={item.id} className="staff-panel-feature" data-selected={form.allowedItems.includes(item.id)}><input type="checkbox" aria-label={`Allow ${item.label}`} checked={form.allowedItems.includes(item.id)} onChange={() => toggle(item.id)} /><span className="min-w-0"><span className="staff-panel-feature-title">{item.label}</span><span className="staff-panel-feature-description">{item.description}</span></span></label>)}</div>
              </section>;
            })}</div>
          </section>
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(null);
  async function load() {
    const [list, options] = await Promise.all([httpClient.get('/tenancy/staff-panels'), httpClient.get('/tenancy/staff-panels/options')]);
    const rows = responseData(list), config = responseData(options);
    if (!Array.isArray(rows) || !Array.isArray(config?.sections)) throw new Error('Unable to load staff panels. Please try again.');
    setPanels(rows); setSections(config.sections); setPresets(config.presets || {});
  }
  useEffect(() => {
    localStorage.removeItem('heylane_staff_panels');
    localStorage.removeItem('heylane_active_staff_panel');
    setPanels([]); setLoading(true); setError('');
    load().catch(err => setError(err.message || 'Unable to load staff panels.')).finally(() => setLoading(false));
  }, [businessId]);
  async function remove(panel) {
    if (!window.confirm(`Remove ${panel.staffName}'s login access? They will no longer be able to sign in to this business.`)) return;
    setBusy(panel.id); setError('');
    try { await httpClient.delete(`/tenancy/staff-panels/${panel.id}`); await load(); setNotice('Staff login access removed.'); }
    catch (err) { setError(err.message || 'Unable to remove this staff panel.'); }
    finally { setBusy(null); }
  }
  const visible = panels.filter(panel => `${panel.panelName} ${panel.staffName} ${panel.email}`.toLowerCase().includes(search.toLowerCase()));
  const itemLabels = Object.fromEntries(sections.flatMap(group => group.items.map(item => [item.id, item.label])));
  return <div className="staff-panels-page w-full space-y-6 pb-12">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-2xl font-bold text-slate-900">Staff Login Panels</h1><p className="mt-2 text-sm text-slate-500">Create personal staff logins and choose exactly what each person can access.</p></div><button type="button" disabled={loading || !sections.length} onClick={() => setForm({})} className="staff-panels-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-50"><UserPlus className="h-4 w-4" />Create staff panel</button></div>
    {error && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}<button type="button" onClick={() => { setLoading(true); load().then(() => setError('')).catch(err => setError(err.message)).finally(() => setLoading(false)); }} className="ml-3 font-bold underline">Retry</button></div>}
    {notice && <div role="status" className="flex items-center justify-between rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss notification"><X className="h-4 w-4" /></button></div>}
    <div className="grid gap-3 sm:grid-cols-3">{[['Staff panels', panels.length], ['Available sections', sections.length], ['Assigned features', new Set(panels.flatMap(panel => panel.allowedItems)).size]].map(([label, count]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{count}</p></div>)}</div>
    <div className="relative"><Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-400" /><input aria-label="Search staff panels" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search staff name, panel or email..." className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm" /></div>
    {loading ? <div role="status" className="flex justify-center gap-2 py-12 text-slate-500"><Loader2 className="h-5 w-5 animate-spin" />Loading staff panels...</div> : !visible.length ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center"><Users className="mx-auto h-10 w-10 text-slate-300" /><h2 className="mt-4 font-semibold text-slate-800">{panels.length ? 'No matching staff panels' : 'No staff panels yet'}</h2><p className="mt-2 text-sm text-slate-500">{panels.length ? 'Try a different search.' : 'Create a staff login and assign the features this person needs.'}</p></div> : <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">{visible.map(panel => <article key={panel.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start gap-3"><div className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><ShieldCheck className="h-5 w-5" /></div><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{roleLabel(panel.roleTag)}</p><h2 className="mt-1 break-words text-lg font-bold text-slate-900">{panel.panelName}</h2></div></div><div className="my-5 space-y-1 text-sm"><p className="font-semibold text-slate-800">{panel.staffName}</p><p className="break-all text-slate-500">{panel.email}</p>{panel.phone && <p className="text-slate-500">{panel.phone}</p>}</div><p className="mb-2 text-xs font-semibold text-slate-400">Assigned features ({panel.allowedItems.length})</p><div className="mb-5 flex flex-wrap gap-1.5">{panel.allowedItems.map(id => <span key={id} className="rounded-full bg-slate-50 px-2.5 py-1 text-xs text-slate-600">{itemLabels[id] || id}</span>)}</div><div className="mt-auto flex gap-2 border-t border-slate-100 pt-4"><button type="button" disabled={busy === panel.id} onClick={() => setForm(panel)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700"><Pencil className="h-4 w-4" />Edit access</button><button type="button" disabled={busy === panel.id} onClick={() => remove(panel)} aria-label={`Remove ${panel.staffName} staff login`} className="rounded-xl border border-red-100 p-3 text-red-600 hover:bg-red-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></div></article>)}</div>}
    {form && <PanelForm panel={form.id ? form : null} sections={sections} presets={presets} onClose={() => setForm(null)} onSaved={async () => { await load(); setForm(null); setNotice(form.id ? 'Staff access updated.' : 'Staff login created. They can now sign in with their email and password.'); }} />}
  </div>;
}
