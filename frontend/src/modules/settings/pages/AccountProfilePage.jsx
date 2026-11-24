import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  KeyRound,
  Save,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Building2,
  LogOut,
  Monitor,
  Calendar,
  ArrowRight,
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { settingsApi } from '@/modules/settings/api/settingsApi';
import NavbarPositionCard from '@/modules/settings/components/NavbarPositionCard';

const unwrap = (res) => (res && typeof res === 'object' && 'data' in res && !Array.isArray(res) ? res.data : res);

function Section({ icon: Icon, title, description, children, action }) {
  return (
    <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs">
      <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Icon className="w-4.5 h-4.5 w-[18px] h-[18px]" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">{title}</h2>
            {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-700 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
    </label>
  );
}

const inputCls =
  'w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 disabled:bg-slate-50 disabled:text-slate-500';

export default function AccountProfilePage() {
  const navigate = useNavigate();
  const { user, logout, fetchCurrentUser } = useAuthStore();

  const [account, setAccount] = useState(null);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [toast, setToast] = useState(null);

  const flash = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    const [me, sess] = await Promise.all([settingsApi.getMyAccount(), settingsApi.getSessions()]);
    const data = unwrap(me);
    if (data) {
      setAccount(data);
      setName(data.name || '');
      setPhone(data.phone || '');
    }
    const list = unwrap(sess);
    setSessions(Array.isArray(list) ? list : []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const membership = account?.memberships?.[0];
  const businessName = membership?.business?.name || user?.business?.name || 'Your Business';
  const role = membership?.role || user?.membershipRole || 'OWNER';
  const email = account?.email || user?.email || '';
  const memberSince = account?.createdAt ? new Date(account.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : null;
  const initials = (name || 'U').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const dirty = account && (name.trim() !== (account.name || '') || phone.trim() !== (account.phone || ''));

  const handleSaveProfile = async () => {
    if (name.trim().length < 2) return flash('error', 'Name must be at least 2 characters.');
    setSavingProfile(true);
    try {
      const updated = unwrap(await settingsApi.updateMyAccount({ name: name.trim(), phone: phone.trim() || undefined }));
      if (updated) {
        setAccount(updated);
        setName(updated.name || '');
        setPhone(updated.phone || '');
      }
      try {
        const stored = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...stored, name: updated?.name ?? name.trim(), phone: updated?.phone ?? phone.trim() }));
      } catch {}
      fetchCurrentUser?.();
      flash('success', 'Account details updated.');
    } catch (err) {
      flash('error', err?.error?.message || err?.message || 'Could not update account details.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) return flash('error', 'New password must be at least 8 characters.');
    if (newPassword !== confirmPassword) return flash('error', 'New password and confirmation do not match.');
    setSavingPw(true);
    try {
      await settingsApi.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      flash('success', 'Password changed successfully.');
    } catch (err) {
      flash('error', err?.error?.message || err?.message || 'Current password is incorrect.');
    } finally {
      setSavingPw(false);
    }
  };

  const handleLogoutEverywhere = async () => {
    try {
      await settingsApi.logoutEverywhere();
    } catch {}
    logout?.();
    navigate('/login', { replace: true });
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6 pb-16">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl border text-sm font-semibold flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-emerald-600 text-white text-xl font-black flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">My Account</p>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 truncate">{name || 'Account Owner'}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" />{email}</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />{role}</span>
            {memberSince && <span className="inline-flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />Member since {memberSince}</span>}
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/settings/business')}
          className="h-10 px-4 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-2 self-start sm:self-center"
        >
          <Building2 className="w-4 h-4 text-slate-500" />
          {businessName}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Personal details */}
      <Section
        icon={User}
        title="Personal Details"
        description="Your login identity and owner contact information. This is separate from your business profile."
        action={
          <button
            type="button"
            onClick={handleSaveProfile}
            disabled={!dirty || savingProfile}
            className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {savingProfile ? 'Saving…' : 'Save'}
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Owner Full Name">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" />
          </Field>
          <Field label="Mobile Number" hint="Used for OTP login and account recovery.">
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input className={`${inputCls} pl-9`} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
            </div>
          </Field>
          <Field label="Login Email" hint="Email is your login ID and cannot be changed here.">
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input className={`${inputCls} pl-9`} value={email} disabled />
            </div>
          </Field>
          <Field label="Role in Business">
            <input className={inputCls} value={`${role} · ${businessName}`} disabled />
          </Field>
        </div>
      </Section>

      {/* Password */}
      <Section icon={KeyRound} title="Password & Security" description="Change the password you use to sign in.">
        <form onSubmit={handleChangePassword} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <Field label="Current Password">
            <input type={showPw ? 'text' : 'password'} className={inputCls} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
          </Field>
          <Field label="New Password" hint="Minimum 8 characters.">
            <input type={showPw ? 'text' : 'password'} className={inputCls} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          </Field>
          <Field label="Confirm New Password">
            <input type={showPw ? 'text' : 'password'} className={inputCls} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
          </Field>
          <div className="md:col-span-3 flex items-center justify-between gap-3">
            <button type="button" onClick={() => setShowPw((v) => !v)} className="text-xs font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1.5">
              {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPw ? 'Hide passwords' : 'Show passwords'}
            </button>
            <button
              type="submit"
              disabled={savingPw}
              className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {savingPw ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>
      </Section>

      {/* Sessions */}
      <Section
        icon={Monitor}
        title="Active Sessions"
        description="Devices currently signed in to your account."
        action={
          <button
            type="button"
            onClick={handleLogoutEverywhere}
            className="h-9 px-3 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out everywhere
          </button>
        }
      >
        {sessions.length === 0 ? (
          <p className="text-xs text-slate-400">No active sessions found.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {sessions.map((s) => (
              <li key={s.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 truncate">{s.platform || 'WEB'} · {s.userAgent ? s.userAgent.slice(0, 60) : s.deviceId}</p>
                  <p className="text-slate-400">
                    {s.ipAddress || 'Unknown IP'} · Last active {s.lastUsedAt ? new Date(s.lastUsedAt).toLocaleString('en-IN') : '—'}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Preferences */}
      <NavbarPositionCard />
    </div>
  );
}
