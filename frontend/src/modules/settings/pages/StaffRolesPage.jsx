import React, { useState, useEffect, useCallback } from 'react';
import { settingsApi } from '@/modules/settings/api/settingsApi';
import {
  Users,
  UserPlus,
  ShieldCheck,
  Download,
  SlidersHorizontal,
  Search,
  CheckCircle2,
  X,
  Shield,
  Trash2
} from 'lucide-react';

// MembershipRole values accepted by POST /tenancy/staff/invite
const ROLE_OPTIONS = [
  { value: 'ADMIN', label: 'Admin (Full Access)' },
  { value: 'MANAGER', label: 'Manager' },
  { value: 'CASHIER', label: 'Cashier / Billing Counter' },
  { value: 'KITCHEN', label: 'Kitchen / KDS' },
  { value: 'STAFF', label: 'Staff' }
];

const EMPTY_INVITE = { name: '', email: '', phone: '', role: 'CASHIER' };

export default function StaffRolesPage() {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('directory'); // 'directory' | 'matrix'
  const [showInviteDrawer, setShowInviteDrawer] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [toastMessage, setToastMessage] = useState(null);
  const [newStaff, setNewStaff] = useState(EMPTY_INVITE);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadStaff = useCallback(async () => {
    try {
      const res = await settingsApi.getStaff();
      const members = (res?.members || []).map((m) => ({
        id: m.id,
        name: m.name || m.email || 'Staff Member',
        email: m.email || '',
        phone: m.phone || '',
        role: m.role,
        status: m.isActive ? 'Active' : 'Suspended',
        since: m.createdAt
      }));
      const invites = (res?.invites || []).map((inv) => ({
        id: inv.id,
        name: inv.email || 'Invited Staff',
        email: inv.email || '',
        phone: inv.phone || '',
        role: inv.role,
        status: 'Invited',
        since: inv.createdAt
      }));
      setStaffList([...members, ...invites]);
      setError('');
    } catch (err) {
      setError(err?.message || 'Failed to load staff');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    if (!newStaff.name || !newStaff.email) return;
    setInviting(true);
    try {
      await settingsApi.inviteStaff({
        name: newStaff.name,
        email: newStaff.email,
        phone: newStaff.phone || undefined,
        role: newStaff.role
      });
      showToast(`Team member ${newStaff.name} added.`);
      setShowInviteDrawer(false);
      setNewStaff(EMPTY_INVITE);
      await loadStaff();
    } catch (err) {
      showToast(err?.message || 'Could not add team member.');
    } finally {
      setInviting(false);
    }
  };

  const handleRemove = async (staff) => {
    if (!window.confirm(`Remove ${staff.name} from this business?`)) return;
    try {
      await settingsApi.removeStaff(staff.id);
      showToast(`${staff.name} removed.`);
      await loadStaff();
    } catch (err) {
      showToast(err?.message || 'Could not remove team member.');
    }
  };

  const filteredStaff = staffList.filter((staff) => {
    const q = searchTerm.toLowerCase();
    return (
      staff.name.toLowerCase().includes(q) ||
      staff.email.toLowerCase().includes(q) ||
      staff.role.toLowerCase().includes(q)
    );
  });

  const roleCounts = staffList.reduce((acc, s) => {
    acc[s.role] = (acc[s.role] || 0) + 1;
    return acc;
  }, {});

  const handleExport = () => {
    const rows = staffList.map((s) => [s.id, s.name, s.email, s.role, s.status].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `staff_roster_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-900 pb-16 antialiased">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Invite Member Drawer Modal */}
      {showInviteDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex justify-end animate-in fade-in">
          <div className="w-full max-w-md bg-white h-full shadow-2xl p-6 flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 leading-tight">Add Team Member</h3>
                    <span className="text-xs font-bold text-slate-500">Grant access to this business</span>
                  </div>
                </div>
                <button
                  onClick={() => setShowInviteDrawer(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleInviteSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={newStaff.name}
                    onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">Email</label>
                  <input
                    type="email"
                    required
                    value={newStaff.email}
                    onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">Phone (optional)</label>
                  <input
                    type="tel"
                    value={newStaff.phone}
                    onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">Role</label>
                  <select
                    value={newStaff.role}
                    onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={inviting}
                  className="mt-2 h-11 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-black transition-all disabled:opacity-60"
                >
                  {inviting ? 'Saving...' : 'Add Team Member'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className="p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-7xl mx-auto w-full">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            Could not load staff: {error}
          </div>
        )}

        {/* Header Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-sm">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[11px] font-black uppercase tracking-wider border border-teal-200/60">
                <Users className="h-3 w-3" /> Team Management
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200/60">
                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                RBAC Enforced
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Staff Directory &amp; Access Control
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500 max-w-2xl">
              Manage the team members who can access this business and their roles.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap self-start md:self-center shrink-0">
            <button
              onClick={handleExport}
              disabled={staffList.length === 0}
              className="h-10 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors flex items-center gap-1.5 border border-slate-200 text-xs font-bold disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span>Export Roster</span>
            </button>
            <button
              onClick={() => setActiveTab(activeTab === 'directory' ? 'matrix' : 'directory')}
              className="h-10 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors flex items-center gap-1.5 border border-slate-200 text-xs font-bold"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
              <span>{activeTab === 'directory' ? 'View Roles' : 'View Staff Roster'}</span>
            </button>
            <button
              onClick={() => setShowInviteDrawer(true)}
              className="h-10 px-4 rounded-xl bg-teal-600 text-white hover:bg-teal-500 transition-all flex items-center gap-2 shadow-md shadow-teal-600/20 text-xs font-bold"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Team Member</span>
            </button>
          </div>
        </div>

        {/* Top KPI Ribbon */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-bold">Total Workforce</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl lg:text-3xl font-black text-slate-900">{staffList.length}</span>
                <span className="text-xs font-bold text-slate-400">Members</span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="inline-flex items-center gap-1 text-[11px] text-teal-700 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-500"></span> {staffList.filter((s) => s.status === 'Active').length} Active
                </span>
                <span className="text-slate-300 text-xs">•</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> {staffList.filter((s) => s.status === 'Invited').length} Invited
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-700 border border-teal-200/60">
              <Users className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-bold">Roles In Use</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl lg:text-3xl font-black text-slate-900">{Object.keys(roleCounts).length}</span>
                <span className="text-xs font-bold text-slate-400">Roles</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-700 border border-indigo-200/60">
              <Shield className="h-6 w-6" />
            </div>
          </div>
        </div>

        {activeTab === 'directory' && (
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search staff by name, role, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="p-4 pl-6">Member</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Added</th>
                    <th className="p-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-slate-400 font-semibold">
                        {loading ? 'Loading staff...' : 'No team members found.'}
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((staff) => (
                      <tr key={`${staff.status}-${staff.id}`} className="hover:bg-slate-50/60 transition-colors">
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-2xl flex items-center justify-center font-black text-xs text-white ${
                                staff.status === 'Invited' ? 'bg-amber-600' : 'bg-teal-600'
                              }`}
                            >
                              {staff.name
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                            <div>
                              <span className="font-bold text-slate-900 block leading-tight">{staff.name}</span>
                              <span className="text-[11px] text-slate-400 font-medium">
                                {staff.email}
                                {staff.phone ? ` • ${staff.phone}` : ''}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 font-bold text-slate-700">{staff.role}</td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              staff.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : staff.status === 'Invited'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {staff.status}
                          </span>
                        </td>
                        <td className="p-4 text-slate-500">{staff.since ? new Date(staff.since).toLocaleDateString('en-IN') : '—'}</td>
                        <td className="p-4 pr-6 text-right">
                          {staff.status !== 'Invited' && staff.role !== 'OWNER' && (
                            <button
                              onClick={() => handleRemove(staff)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                              title="Remove from business"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'matrix' && (
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 p-6 space-y-4">
            <h3 className="text-sm font-black text-slate-900">Roles in use</h3>
            {Object.keys(roleCounts).length === 0 ? (
              <p className="text-xs text-slate-400 font-semibold">No team members yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {Object.entries(roleCounts).map(([role, count]) => (
                  <span key={role} className="px-3 py-1 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 border border-slate-200">
                    {role}: {count}
                  </span>
                ))}
              </div>
            )}
            <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
              The permissions matrix is not available yet. There is no backend endpoint to read or edit role permissions.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
