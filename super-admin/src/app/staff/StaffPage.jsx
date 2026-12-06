import React, { useEffect, useRef, useState } from 'react';
import {
  UserCog,
  UserPlus,
  Users,
  Search,
  RefreshCw,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  Ban,
  Trash2,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { SupportShiftsSection } from './SupportShiftsSection';
import { useAuth } from '../../store/authStore';
import { apiError } from '../../lib/api';
import { formatDate } from '../../lib/utils';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

const ROLE_LABEL = (role) =>
  String(role || '')
    .split('_')
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(' ');

const PERMISSION_META = {
  'leads:read': { label: 'Leads (View)', group: 'Marketing & CEO', desc: 'See shared customer leads, contact info, and call history.' },
  'leads:create': { label: 'Leads (Create)', group: 'Marketing & CEO', desc: 'Add new marketing leads and run duplicate checks.' },
  'leads:edit': { label: 'Leads (Edit Details & Stage)', group: 'Marketing & CEO', desc: 'Update lead stage, interest level, follow-up date, and notes.' },
  'leads:assign': { label: 'Leads (Assign Staff)', group: 'Marketing & CEO', desc: 'Assign or reassign leads to marketing team members.' },
  'leads:call': { label: 'Cold Calls (Log Attempts)', group: 'Marketing & CEO', desc: 'Record cold call outcomes and schedule next follow-ups.' },
  'leads:overview': { label: 'CEO Main Dashboard (Business & Lead Overview)', group: 'Marketing & CEO', desc: 'View CEO Business Overview, payments, registrations, and Marketing Lead charts.' },
  'overview:read': { label: 'Platform Overview Dashboard', group: 'Workspace', desc: 'View main Master Panel KPIs, platform sales chart, and recent businesses.' },
  'businesses:read': { label: 'Businesses (View)', group: 'Workspace', desc: 'Browse registered businesses, 9-digit Business IDs, and details.' },
  'businesses:manage': { label: 'Businesses (Approve & Edit)', group: 'Workspace', desc: 'Create, activate, suspend, or restore business accounts.' },
  'users:read': { label: 'Customers & Users', group: 'Workspace', desc: 'View customer accounts, mobile/email, and support messages.' },
  'user_activity:read': { label: 'User Activity & Cart Funnel', group: 'Workspace', desc: 'Inspect mobile screen-time usage and checkout drop-off funnels.' },
  'staff:read': { label: 'Internal Staff (View)', group: 'Workspace', desc: 'View internal platform team members and their assigned roles.' },
  'staff:manage': { label: 'Internal Staff (Invite, Edit, Delete)', group: 'Workspace', desc: 'Add, edit roles/permissions, deactivate, or remove internal staff.' },
  'billing:read': { label: 'Subscriptions & Transactions (View)', group: 'Commerce', desc: 'View business plans, active subscriptions, and payment records.' },
  'billing:manage': { label: 'Plans & Billing (Manage)', group: 'Commerce', desc: 'Create/edit SaaS plans, coupons, and sync or record payments.' },
  'analytics:read': { label: 'Analytics & Reports', group: 'Commerce', desc: 'View 6-month revenue growth and industry distribution reports.' },
  'notifications:send': { label: 'Push Notifications', group: 'Engagement', desc: 'Send platform announcements to businesses, staff, or customers.' },
  'moderation:manage': { label: 'Switch Moderation', group: 'Engagement', desc: 'Approve or reject product switch requests and fraud alerts.' },
  'access:manage': { label: 'Access Control', group: 'Administration', desc: 'Suspend/reactivate user accounts and manage lead access.' },
  'agents:manage': { label: 'AI Agents & MCP', group: 'Administration', desc: 'Create and revoke API/MCP agent credentials.' },
  'audit_logs:read': { label: 'Audit Trail', group: 'Administration', desc: 'Read immutable platform and per-business audit logs.' },
  'health:read': { label: 'System Health & Backups (View)', group: 'Administration', desc: 'View API, database, backup, and security health telemetry.' },
  'health:manage': { label: 'System Health & Backups (Manage)', group: 'Administration', desc: 'Run backups, restore drills, and resolve system incidents.' },
  'privacy:read': { label: 'Privacy & Compliance (View)', group: 'Administration', desc: 'View DPDP consents, DSAR requests, and compliance incidents.' },
  'privacy:manage': { label: 'Privacy, DSAR & Incidents (Manage)', group: 'Administration', desc: 'Process erasure requests, retention sweeps, and CERT-In/DPDP reports.' },
  'support:read': { label: 'Support Queue & Shifts (View)', group: 'Administration', desc: 'View 24/7 support tickets, shift roster, and coverage gaps.' },
  'support:manage': { label: 'Support Tickets & Handovers (Manage)', group: 'Administration', desc: 'Reply, assign, resolve tickets, and submit shift handovers.' },
  'support:shifts': { label: 'Support Shifts (Edit Roster)', group: 'Administration', desc: 'Create, assign, and update 24/7 support shifts and availability.' },
  'support:escalate': { label: 'Support Escalations (Transfer Teams)', group: 'Administration', desc: 'Escalate or transfer tickets between Common, Technical, and Payment Support.' },
  'settings:manage': { label: 'System Settings', group: 'Administration', desc: 'Update global platform settings and promotional banners.' },
};

const PERMISSION_GROUPS = ['Marketing & CEO', 'Workspace', 'Commerce', 'Engagement', 'Administration'];

const ROLE_SUGGESTION = {
  MARKETING: 'Manage leads and call attempts. Lead assignment can be granted separately.',
  CEO: 'Read shared lead records and the CEO lead overview without editing them.',
  SUPPORT: 'Best for customer care & support agents helping users and checking failed orders.',
  OPERATIONS_ADMIN: 'Best for operations managers onboarding businesses, moderating switches, and sending alerts.',
  ANALYST: 'Best for finance, growth, and BI team members tracking revenue, usage, and funnels.',
  AUDITOR: 'Best for compliance & risk reviewers inspecting audit logs and user activity (read-only).',
  SUPER_ADMIN: 'Best for founders & platform owners with full control over staff, billing, and settings.',
};

const permLabel = (perm) => PERMISSION_META[perm]?.label || perm.replace(':', ' · ').replaceAll('_', ' ');

function FeatureChecklist({ permissionsCatalog, selectedPermissions, isSuperRole, isRowLocked, canGrantPerm, onToggle }) {
  const grouped = PERMISSION_GROUPS.map((group) => ({
    group,
    items: permissionsCatalog.filter((p) => (PERMISSION_META[p]?.group || 'Administration') === group),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-3 max-h-64 overflow-y-auto p-3 rounded-lg border border-[#dce8db] bg-[#f7faf7]">
      {grouped.map(({ group, items }) => (
        <div key={group} className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#3e5832] border-b border-[#dce8db] pb-1">
            {group}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {items.map((perm) => {
              const meta = PERMISSION_META[perm];
              const disabled = isRowLocked || isSuperRole || !canGrantPerm(perm);
              const checked = isSuperRole || selectedPermissions.includes(perm);
              return (
                <label
                  key={perm}
                  className={`flex items-start gap-2 rounded-md border p-2 text-xs transition ${
                    checked ? 'border-[#86b89a] bg-white' : 'border-transparent hover:bg-white/70'
                  } ${disabled ? 'cursor-not-allowed opacity-65' : 'cursor-pointer'}`}
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 shrink-0"
                    disabled={disabled}
                    checked={checked}
                    onChange={() => onToggle(perm)}
                  />
                  <span>
                    <strong className="block font-semibold text-[#203b30]">{permLabel(perm)}</strong>
                    {meta?.desc && (
                      <span className="block text-[11px] leading-snug text-[#60715c]">{meta.desc}</span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

const blankForm = {
  mode: 'NEW',
  userId: '',
  role: 'SUPPORT',
  permissions: [],
  name: '',
  email: '',
  password: '',
  notes: '',
  reason: '',
};

export function StaffPage() {
  const { user, hasPermission, isSuperAdmin } = useAuth();
  const canManage = hasPermission('staff:manage');

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Invite modal state
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(blankForm);
  const [accountSearch, setAccountSearch] = useState('');
  const [accountOptions, setAccountOptions] = useState([]);
  const [accountLoading, setAccountLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Detail / edit modal state
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [edit, setEdit] = useState({
    name: '',
    role: 'SUPPORT',
    permissions: [],
    isActive: true,
    notes: '',
    reason: '',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const requestRef = useRef(0);
  const detailRequestRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setQuery(search);
    }, 280);
    return () => clearTimeout(timer);
  }, [search]);

  async function load() {
    const id = ++requestRef.current;
    setLoading(true);
    setError('');
    try {
      const result = await adminService.getStaff({
        page,
        limit: 20,
        ...(query ? { search: query } : {}),
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      if (id === requestRef.current) setData(result);
    } catch (e) {
      if (id === requestRef.current) setError(apiError(e));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [page, query, roleFilter, statusFilter]);

  useEffect(() => {
    if (!addOpen || form.mode !== 'EXISTING') return;
    let active = true;
    setAccountLoading(true);
    adminService
      .getStaffOptions({ search: accountSearch })
      .then((res) => {
        if (active) setAccountOptions(res.users || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAccountLoading(false);
      });
    return () => {
      active = false;
    };
  }, [addOpen, form.mode, accountSearch]);

  const rolesList = data?.roles || [];
  const permissionsCatalog = [...new Set([...(data?.permissionsCatalog || []), ...Object.keys(PERMISSION_META)])];

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz';
    const nums = '23456789';
    let out = 'Hl@';
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    for (let i = 0; i < 3; i++) out += nums[Math.floor(Math.random() * nums.length)];
    return out;
  };

  const openInviteModal = () => {
    const defaultRole = rolesList.find((r) => r.id === 'SUPPORT') || rolesList[0];
    setForm({
      ...blankForm,
      role: defaultRole?.id || 'SUPPORT',
      permissions: defaultRole?.permissions || [],
      password: generateTempPassword(),
      reason: 'Onboarded internal staff via Master Panel',
    });
    setShowPassword(true);
    setFormError('');
    setAddOpen(true);
  };

  const handleRoleChangeInAdd = (nextRole) => {
    const roleMeta = rolesList.find((r) => r.id === nextRole);
    setForm((f) => ({
      ...f,
      role: nextRole,
      permissions: roleMeta ? [...roleMeta.permissions] : f.permissions,
    }));
  };

  const toggleAddPerm = (perm) => {
    if (!hasPermission(perm) && !isSuperAdmin) return;
    setForm((f) => {
      const has = f.permissions.includes(perm);
      return {
        ...f,
        permissions: has ? f.permissions.filter((p) => p !== perm) : [...f.permissions, perm],
      };
    });
  };

  const submitInvite = async (e) => {
    e.preventDefault();
    setFormError('');
    if (form.mode === 'NEW') {
      if (form.name.trim().length < 2) {
        setFormError('Full Name is required (at least 2 characters).');
        return;
      }
      if (!form.email.trim().includes('@')) {
        setFormError('Valid Work Email is required.');
        return;
      }
      if (form.password.length < 10 || !/[a-zA-Z]/.test(form.password) || !/\d/.test(form.password)) {
        setFormError('Temporary Password must be at least 10 characters and include at least 1 letter and 1 number.');
        return;
      }
    }
    if (form.mode === 'EXISTING' && !form.userId) {
      setFormError('Select an existing user account.');
      return;
    }
    const reasonText = form.reason.trim() || 'Onboarded internal staff via Master Panel';
    if (reasonText.length < 3) {
      setFormError('Please provide an audit reason (at least 3 characters).');
      return;
    }

    setSaving(true);
    try {
      const created = await adminService.createStaff({
        mode: form.mode,
        role: form.role,
        permissions: form.permissions,
        ...(form.mode === 'EXISTING'
          ? { userId: form.userId }
          : { name: form.name.trim(), email: form.email.trim(), password: form.password }),
        ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
        reason: reasonText,
      });
      setAddOpen(false);
      const createdEmail = created?.user?.email || form.email.trim();
      setNotice(
        form.mode === 'NEW'
          ? `Onboarded ${createdEmail}. Temporary password: ${form.password} (staff must change it on first login).`
          : `Internal staff access granted to ${createdEmail}.`,
      );
      await load();
    } catch (err) {
      setFormError(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const openDetailModal = async (item) => {
    setSelected(item);
    setDetail(item);
    setDetailError('');
    setEdit({
      name: item.user?.name || '',
      role: item.role,
      permissions: [...(item.permissions || [])],
      isActive: Boolean(item.isActive),
      notes: item.notes || '',
      reason: '',
    });
    const seq = ++detailRequestRef.current;
    setDetailLoading(true);
    try {
      const res = await adminService.getStaffMember(item.id);
      if (seq === detailRequestRef.current) {
        setDetail(res);
        setEdit({
          name: res.user?.name || '',
          role: res.role,
          permissions: [...(res.permissions || [])],
          isActive: Boolean(res.isActive),
          notes: res.notes || '',
          reason: '',
        });
      }
    } catch (e) {
      if (seq === detailRequestRef.current) setDetailError(apiError(e));
    } finally {
      if (seq === detailRequestRef.current) setDetailLoading(false);
    }
  };

  const handleEditRoleChange = (nextRole) => {
    const roleMeta = rolesList.find((r) => r.id === nextRole);
    setEdit((prev) => ({
      ...prev,
      role: nextRole,
      permissions: roleMeta ? [...roleMeta.permissions] : prev.permissions,
    }));
  };

  const toggleEditPerm = (perm) => {
    if (!canManage || (!hasPermission(perm) && !isSuperAdmin)) return;
    setEdit((prev) => {
      const has = prev.permissions.includes(perm);
      return {
        ...prev,
        permissions: has ? prev.permissions.filter((p) => p !== perm) : [...prev.permissions, perm],
      };
    });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setDetailError('');
    if (edit.reason.trim().length < 3) {
      setDetailError('Please enter a short reason for the audit trail.');
      return;
    }
    setSaving(true);
    try {
      await adminService.updateStaff(selected.id, {
        name: edit.name.trim(),
        role: edit.role,
        permissions: edit.permissions,
        isActive: edit.isActive,
        notes: edit.notes.trim(),
        reason: edit.reason.trim(),
      });
      setSelected(null);
      setDetail(null);
      setNotice('Internal staff profile updated and logged.');
      await load();
    } catch (err) {
      setDetailError(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const openDeleteModal = (item) => {
    setDeleteTarget(item);
    setDeleteReason('');
    setDeleteError('');
  };

  const confirmDelete = async (e) => {
    e.preventDefault();
    if (!deleteTarget) return;
    if (deleteReason.trim().length < 3) {
      setDeleteError('Please enter a short reason for the audit log.');
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      await adminService.deleteStaff(deleteTarget.id, deleteReason.trim());
      setDeleteTarget(null);
      setSelected(null);
      setDetail(null);
      setNotice('Internal staff access removed and recorded in the Audit Log.');
      await load();
    } catch (err) {
      setDeleteError(apiError(err));
    } finally {
      setDeleting(false);
    }
  };

  const summary = data?.summary || { total: 0, active: 0, inactive: 0, superAdmins: 0 };
  const items = data?.items || [];
  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / (data?.limit || 20)));

  const inputStyle = {
    width: '100%',
    padding: '8px 11px',
    fontSize: '13px',
    color: '#203b30',
    backgroundColor: '#ffffff',
    border: '1px solid #d5e1d7',
    borderRadius: '9px',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '11px',
    fontWeight: 600,
    color: '#5a7263',
    marginBottom: '5px',
  };

  return (
    <div className="space-y-5" style={{ fontFamily: 'Geist, system-ui, sans-serif', color: '#203b30' }}>
      <div className="page-heading">
        <div>
          <span className="eyebrow">INTERNAL ADMINISTRATION</span>
          <h1>
            Staff management<span className="title-dot">.</span>
          </h1>
          <p>
            Manage HeyLane internal company staff, Master Panel roles, module permissions, and access status. Business owners and employees are managed separately inside their Business Panels.
          </p>
        </div>
        <div className="heading-actions">
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
          {canManage && (
            <Button variant="primary" size="sm" icon={UserPlus} onClick={openInviteModal}>
              Invite Internal Staff
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <div
          style={{
            borderRadius: '11px',
            border: '1px solid #a7f3d0',
            backgroundColor: '#ecfdf5',
            color: '#065f46',
            padding: '11px 16px',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            style={{ background: 'transparent', border: 0, color: '#065f46', fontWeight: 600 }}
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            borderRadius: '11px',
            border: '1px solid #fecdd3',
            backgroundColor: '#fff1f2',
            color: '#9f1239',
            padding: '12px 16px',
            fontSize: '13px',
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '14px',
        }}
      >
        {[
          { label: 'Internal Staff', value: summary.total, icon: Users },
          { label: 'Active Access', value: summary.active, icon: CheckCircle2 },
          { label: 'Deactivated', value: summary.inactive, icon: Ban },
          { label: 'Active Super Admins', value: summary.superAdmins, icon: ShieldCheck },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <div style={{ fontSize: '12px', color: '#5a7263', fontWeight: 500 }}>{stat.label}</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#103f31', marginTop: '4px' }}>
                  {stat.value}
                </div>
              </div>
              <stat.icon size={20} color="#007f5f" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #e4ebe4',
            backgroundColor: '#f7faf7',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <label style={labelStyle}>Search Staff</label>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                color="#7b8e82"
                style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name, work email, or role"
                style={{ ...inputStyle, paddingLeft: '32px' }}
              />
            </div>
          </div>
          <div>
            <label style={labelStyle}>Internal Role</label>
            <select
              value={roleFilter}
              onChange={(e) => {
                setPage(1);
                setRoleFilter(e.target.value);
              }}
              style={inputStyle}
            >
              <option value="">All Internal Roles</option>
              {rolesList.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Account Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              style={inputStyle}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" style={{ fontSize: '13px' }}>
              <thead>
                <tr
                  style={{
                    borderBottom: '1px solid #e4ebe4',
                    backgroundColor: '#f4f8f4',
                    color: '#5a7263',
                    fontSize: '11px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}
                >
                  <th className="py-3 px-4">Staff Name</th>
                  <th className="py-3 px-4">Work Email</th>
                  <th className="py-3 px-4">Internal Role</th>
                  <th className="py-3 px-4">Permissions</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center" style={{ color: '#7b8e82' }}>
                      Loading internal staff...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center" style={{ color: '#7b8e82' }}>
                      No internal staff accounts match your filter.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => openDetailModal(item)}
                      className="cursor-pointer hover:bg-[#f6faf6]"
                      style={{ borderBottom: '1px solid #edf2ed' }}
                    >
                      <td className="py-3.5 px-4">
                        <div style={{ fontWeight: 600, color: '#1a392a' }}>{item.user?.name || '—'}</div>
                        {item.notes && (
                          <div style={{ fontSize: '12px', color: '#7b8e82', marginTop: '2px' }}>{item.notes}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4" style={{ color: '#355444' }}>
                        {item.user?.email || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '3px 9px',
                            borderRadius: '7px',
                            backgroundColor: item.role === 'SUPER_ADMIN' ? '#103f31' : '#eef4ef',
                            color: item.role === 'SUPER_ADMIN' ? '#ffffff' : '#204939',
                            fontSize: '12px',
                            fontWeight: 600,
                          }}
                        >
                          <ShieldCheck size={13} />
                          {ROLE_LABEL(item.role)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4" style={{ fontSize: '12px', color: '#5a7263' }}>
                        {(item.permissions || []).length} modules
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          style={{
                            display: 'inline-flex',
                            padding: '3px 10px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: 600,
                            backgroundColor: item.isActive ? '#ecfdf5' : '#f4f6f4',
                            color: item.isActive ? '#047857' : '#5b6c61',
                            border: `1px solid ${item.isActive ? '#a7f3d0' : '#dce4dd'}`,
                          }}
                        >
                          {item.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDetailModal(item);
                            }}
                          >
                            {canManage ? 'Manage' : 'View'}
                          </Button>
                          {canManage && item.userId !== user?.id && (
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={Trash2}
                              onClick={(e) => {
                                e.stopPropagation();
                                openDeleteModal(item);
                              }}
                              style={{ color: '#be123c', borderColor: '#fecdd3' }}
                            >
                              Delete
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div
            style={{
              padding: '12px 20px',
              borderTop: '1px solid #e4ebe4',
              backgroundColor: '#f7faf7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '12px',
              color: '#5a7263',
            }}
          >
            <span>
              Total: <strong>{data?.total || 0}</strong> · Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <SupportShiftsSection staffList={data?.items || []} />

      {/* Invite / Add Internal Staff Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Invite Internal Staff">
        <form onSubmit={submitInvite} className="space-y-4" style={{ fontSize: '13px' }}>
          <div className="flex gap-2">
            {[
              { id: 'NEW', label: 'Create New Account' },
              { id: 'EXISTING', label: 'Grant to Existing User' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setForm((f) => ({ ...f, mode: m.id }))}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '12px',
                  border: '1px solid #d5e1d7',
                  backgroundColor: form.mode === m.id ? '#103f31' : '#ffffff',
                  color: form.mode === m.id ? '#ffffff' : '#203b30',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          {form.mode === 'NEW' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label style={labelStyle}>Full Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Priya Sharma"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Work Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="priya@heylane.in"
                  style={inputStyle}
                />
              </div>
              <div className="md:col-span-2">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                  <label style={{ ...labelStyle, marginBottom: 0 }}>Temporary Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((f) => ({ ...f, password: generateTempPassword() }));
                      setShowPassword(true);
                    }}
                    style={{
                      background: 'transparent',
                      border: 0,
                      padding: 0,
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#007f5f',
                    }}
                  >
                    Generate strong password
                  </button>
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={10}
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder="At least 10 characters with letter + number"
                    style={{ ...inputStyle, paddingRight: '38px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 0,
                      color: '#5a7263',
                    }}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label style={labelStyle}>Search Existing Account</label>
              <input
                type="text"
                value={accountSearch}
                onChange={(e) => setAccountSearch(e.target.value)}
                placeholder="Search by name or email..."
                style={inputStyle}
              />
              <select
                value={form.userId}
                onChange={(e) => setForm((f) => ({ ...f, userId: e.target.value }))}
                style={inputStyle}
              >
                <option value="">{accountLoading ? 'Searching...' : 'Select account'}</option>
                {accountOptions.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email || u.phone || u.id})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label style={labelStyle}>Suggested Internal Role</label>
            <div className="grid grid-cols-1 gap-2 mb-2">
              {rolesList
                .filter((r) => isSuperAdmin || r.id !== 'SUPER_ADMIN')
                .map((r) => {
                  const selectedRole = form.role === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleRoleChangeInAdd(r.id)}
                      style={{
                        textAlign: 'left',
                        padding: '10px 12px',
                        borderRadius: '9px',
                        border: selectedRole ? '1.5px solid #103f31' : '1px solid #dce8db',
                        backgroundColor: selectedRole ? '#f4f8f2' : '#ffffff',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <strong style={{ color: '#103f31', fontSize: '13px' }}>{r.name}</strong>
                        <span style={{ fontSize: '11px', fontWeight: 600, color: '#007f5f' }}>
                          {r.permissions.length} features
                        </span>
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#5a7263', marginTop: '2px' }}>
                        {ROLE_SUGGESTION[r.id] || r.description}
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>

          <div>
            <label style={labelStyle}>
              Features Provided ({form.role === 'SUPER_ADMIN' ? permissionsCatalog.length : form.permissions.length} selected)
            </label>
            <FeatureChecklist
              permissionsCatalog={permissionsCatalog}
              selectedPermissions={form.permissions}
              isSuperRole={form.role === 'SUPER_ADMIN'}
              isRowLocked={false}
              canGrantPerm={(perm) => isSuperAdmin || hasPermission(perm)}
              onToggle={toggleAddPerm}
            />
          </div>

          <div>
            <label style={labelStyle}>Audit Reason</label>
            <input
              type="text"
              required
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
              placeholder="e.g. Onboarding new customer support specialist"
              style={inputStyle}
            />
          </div>

          {formError && (
            <div style={{ color: '#be123c', fontSize: '12px', fontWeight: 600 }}>{formError}</div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : 'Onboard Staff'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Staff Profile & Permissions Modal */}
      <Modal
        isOpen={Boolean(selected)}
        onClose={() => {
          setSelected(null);
          setDetail(null);
        }}
        title={detail?.user?.name || 'Internal Staff Profile'}
      >
        {detailLoading && !detail ? (
          <div className="py-8 text-center text-sm" style={{ color: '#7b8e82' }}>
            Loading staff profile...
          </div>
        ) : (
          detail && (
            <form onSubmit={saveEdit} className="space-y-4" style={{ fontSize: '13px' }}>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  backgroundColor: '#f4f8f2',
                  border: '1px solid #dce8db',
                }}
              >
                <div style={{ fontWeight: 700, color: '#103f31' }}>{detail.user?.email}</div>
                <div style={{ fontSize: '12px', color: '#5a7263', marginTop: '2px' }}>
                  Staff Record ID: <span style={{ fontFamily: 'ui-monospace, monospace' }}>{detail.id}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label style={labelStyle}>Full Name</label>
                  <input
                    type="text"
                    disabled={!canManage}
                    value={edit.name}
                    onChange={(e) => setEdit((prev) => ({ ...prev, name: e.target.value }))}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Internal Role</label>
                  <select
                    disabled={!canManage}
                    value={edit.role}
                    onChange={(e) => handleEditRoleChange(e.target.value)}
                    style={inputStyle}
                  >
                    {rolesList
                      .filter((r) => isSuperAdmin || r.id !== 'SUPER_ADMIN' || detail.role === 'SUPER_ADMIN')
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Internal Access Status</label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={!canManage}
                    onClick={() => setEdit((prev) => ({ ...prev, isActive: !prev.isActive }))}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '8px',
                      fontWeight: 600,
                      fontSize: '12px',
                      border: '1px solid #d5e1d7',
                      backgroundColor: edit.isActive ? '#ecfdf5' : '#fff1f2',
                      color: edit.isActive ? '#047857' : '#be123c',
                    }}
                  >
                    {edit.isActive ? 'Active (Click to Deactivate)' : 'Inactive (Click to Reactivate)'}
                  </button>
                  <span style={{ fontSize: '11px', color: '#5a7263' }}>
                    Revokes Master Panel sessions only; preserves separate business memberships.
                  </span>
                </div>
              </div>

              <div>
                <label style={labelStyle}>
                  Features Provided ({edit.role === 'SUPER_ADMIN' ? permissionsCatalog.length : edit.permissions.length})
                </label>
                <FeatureChecklist
                  permissionsCatalog={permissionsCatalog}
                  selectedPermissions={edit.permissions}
                  isSuperRole={edit.role === 'SUPER_ADMIN'}
                  isRowLocked={!canManage}
                  canGrantPerm={(perm) => isSuperAdmin || hasPermission(perm)}
                  onToggle={toggleEditPerm}
                />
              </div>

              {canManage && (
                <div>
                  <label style={labelStyle}>Audit Reason</label>
                  <input
                    type="text"
                    required
                    value={edit.reason}
                    onChange={(e) => setEdit((prev) => ({ ...prev, reason: e.target.value }))}
                    placeholder="Reason for change (required for Audit Log)"
                    style={inputStyle}
                  />
                </div>
              )}

              {detailError && (
                <div style={{ color: '#be123c', fontSize: '12px', fontWeight: 600 }}>{detailError}</div>
              )}

              {Array.isArray(detail.history) && detail.history.length > 0 && (
                <div className="pt-2 border-t border-[#e4ebe4]">
                  <div style={{ ...labelStyle, marginBottom: '8px' }}>Recent Audit History</div>
                  <div className="space-y-2 max-h-36 overflow-y-auto">
                    {detail.history.map((h) => (
                      <div key={h.id} className="staff-history">
                        <div className="flex justify-between">
                          <strong style={{ color: '#103f31' }}>{h.action}</strong>
                          <span>{formatDate(h.createdAt)}</span>
                        </div>
                        <p>
                          By {h.actor?.name || h.actor?.email || h.actorId || 'System'}
                          {h.after?.reason ? ` · ${h.after.reason}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2">
                <div>
                  {canManage && detail.userId !== user?.id && (
                    <Button
                      type="button"
                      variant="secondary"
                      icon={Trash2}
                      onClick={() => openDeleteModal(detail)}
                      style={{ color: '#be123c', borderColor: '#fecdd3' }}
                    >
                      Delete Staff
                    </Button>
                  )}
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setSelected(null);
                      setDetail(null);
                    }}
                  >
                    Close
                  </Button>
                  {canManage && (
                    <Button type="submit" variant="primary" disabled={saving}>
                      {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  )}
                </div>
              </div>
            </form>
          )
        )}
      </Modal>

      {/* Delete Internal Staff Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove Internal Staff Access"
      >
        {deleteTarget && (
          <form onSubmit={confirmDelete} className="space-y-4" style={{ fontSize: '13px' }}>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: '#fff1f2',
                border: '1px solid #fecdd3',
                color: '#9f1239',
              }}
            >
              <strong>{deleteTarget.user?.name || deleteTarget.user?.email}</strong> ({ROLE_LABEL(deleteTarget.role)}) will lose all Master Panel access and active Master Panel sessions immediately. Any separate Business Panel membership is preserved.
            </div>
            <div>
              <label style={labelStyle}>Audit Reason</label>
              <input
                type="text"
                required
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="e.g. Staff offboarding or role cleanup"
                style={inputStyle}
              />
            </div>
            {deleteError && (
              <div style={{ color: '#be123c', fontSize: '12px', fontWeight: 600 }}>{deleteError}</div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={deleting}
                style={{ backgroundColor: '#be123c', borderColor: '#be123c' }}
              >
                {deleting ? 'Removing...' : 'Confirm Delete'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
