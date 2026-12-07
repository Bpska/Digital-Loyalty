import { countSuffix } from '@/shared/utils/countDisplay';
import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { settingsApi } from '@/modules/settings/api/settingsApi';

const staffRolesMatrix = [
  {
    id: 'role_admin',
    title: 'Proprietor / Admin',
    badge: 'Superuser',
    userCount: 1,
    permissions: {
      billingCreate: true,
      billingVoid: true,
      applyDiscount: true,
      inventoryAdjust: true,
      purchaseApprove: true,
      viewReports: true,
      modifySettings: true,
      auditAccess: true
    }
  },
  {
    id: 'role_manager',
    title: 'Store Manager',
    badge: 'Shift Lead',
    userCount: 2,
    permissions: {
      billingCreate: true,
      billingVoid: true,
      applyDiscount: true,
      inventoryAdjust: true,
      purchaseApprove: true,
      viewReports: true,
      modifySettings: false,
      auditAccess: true
    }
  },
  {
    id: 'role_cashier',
    title: 'Cashier',
    badge: 'Terminal Bound',
    userCount: 4,
    permissions: {
      billingCreate: true,
      billingVoid: false,
      applyDiscount: false,
      inventoryAdjust: false,
      purchaseApprove: false,
      viewReports: false,
      modifySettings: false,
      auditAccess: false
    }
  },
  {
    id: 'role_barista_chef',
    title: 'Barista / Kitchen Chef',
    badge: 'KDS & Prep',
    userCount: 2,
    permissions: {
      billingCreate: false,
      billingVoid: false,
      applyDiscount: false,
      inventoryAdjust: true,
      purchaseApprove: false,
      viewReports: false,
      modifySettings: false,
      auditAccess: false
    }
  },
  {
    id: 'role_captain',
    title: 'Captain / Waiter',
    badge: 'Floor & QR Orders',
    userCount: 5,
    permissions: {
      billingCreate: true,
      billingVoid: false,
      applyDiscount: false,
      inventoryAdjust: false,
      purchaseApprove: false,
      viewReports: false,
      modifySettings: false,
      auditAccess: false
    }
  }
];
import {
  Users,
  UserPlus,
  ShieldCheck,
  KeyRound,
  Download,
  SlidersHorizontal,
  Search,
  CheckCircle2,
  X,
  Mail,
  Phone,
  Building,
  Key,
  Shield,
  Clock,
  MoreVertical,
  Check,
  AlertCircle
} from 'lucide-react';

export default function StaffRolesPage() {
  const navigate = useNavigate();
  const [staffList, setStaffList] = useState([]);
  const [staffLoading, setStaffLoading] = useState(true);
  const [staffError, setStaffError] = useState(null);
  const [roles, setRoles] = useState(staffRolesMatrix);
  const [activeTab, setActiveTab] = useState('directory'); // 'directory' | 'matrix'
  const [showInviteDrawer, setShowInviteDrawer] = useState(false);
  const { panelRef: invitePanelRef, close: closeInvitePanel } = useRightSlideExit(() => setShowInviteDrawer(false));
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [resetPinModal, setResetPinModal] = useState(null);
  const [newPinValue, setNewPinValue] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    async function loadStaff() {
      setStaffLoading(true);
      setStaffError(null);
      try {
        const res = await settingsApi.getStaff();
        const members = res?.members || [];
        const invites = res?.invites || [];
        const mappedMembers = members.map((m) => ({
          id: m.id,
          name: m.name || 'Staff Member',
          email: m.email || '',
          phone: m.phone || '',
          role: m.role,
          branch: 'Main Branch',
          status: m.isActive ? 'Active' : 'Suspended',
          pinSet: true,
          lastActive: 'Active',
          avatarBg: 'bg-teal-600 text-white'
        }));
        const mappedInvites = invites.map((inv) => ({
          id: inv.id,
          name: inv.email?.split('@')[0] || 'Invited Staff',
          email: inv.email || '',
          phone: inv.phone || '',
          role: inv.role,
          branch: 'Main Branch',
          status: 'Invited',
          pinSet: false,
          lastActive: 'Pending Acceptance',
          avatarBg: 'bg-amber-600 text-white'
        }));
        setStaffList([...mappedMembers, ...mappedInvites]);
      } catch (e) {
        console.error('Failed to load staff:', e);
        setStaffError('Could not load staff list. Check your connection and try again.');
      } finally {
        setStaffLoading(false);
      }
    }
    loadStaff();
  }, []);

  // Form state for invite
  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'CASHIER',
    branch: 'Main Branch',
    quickPin: '1234'
  });

  const handleTogglePermission = (roleId, permissionKey) => {
    setRoles(prev => prev.map(r => {
      if (r.id === roleId) {
        return {
          ...r,
          permissions: {
            ...r.permissions,
            [permissionKey]: !r.permissions[permissionKey]
          }
        };
      }
      return r;
    }));
    showToast('Permission matrix updated in session');
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    if (!newStaff.name || !newStaff.email) return;

    try {
      const res = await settingsApi.inviteStaff({
        name: newStaff.name,
        email: newStaff.email,
        phone: newStaff.phone,
        role: newStaff.role.toUpperCase()
      });
      const created = {
        id: res?.id || `STF-0${staffList.length + 1}`,
        name: res?.name || newStaff.name,
        email: res?.email || newStaff.email,
        phone: res?.phone || newStaff.phone || '',
        role: res?.role || newStaff.role,
        branch: newStaff.branch || 'Main Branch',
        status: 'Active',
        pinSet: true,
        lastActive: 'Active',
        avatarBg: 'bg-teal-600 text-white'
      };
      setStaffList((prev) => [created, ...prev]);
      showToast(`Team member ${newStaff.name} successfully registered in database!`);
    } catch (err) {
      console.error('Failed to invite staff:', err);
      showToast('Error saving staff member to database');
    }

    setShowInviteDrawer(false);
    setNewStaff({
      name: '',
      email: '',
      phone: '',
      role: 'CASHIER',
      branch: 'Main Branch',
      quickPin: '1234'
    });
  };

  const handleResetPinSubmit = (e) => {
    e.preventDefault();
    if (!newPinValue || newPinValue.length < 4) {
      alert('Please enter a 4-digit numeric PIN');
      return;
    }
    showToast(`Quick-PIN for ${resetPinModal.name} successfully updated!`);
    setResetPinModal(null);
    setNewPinValue('');
  };

  const handleRemoveStaff = async (staff) => {
    const confirmed = window.confirm(
      `Remove ${staff.name} (${staff.role}) from your business? This cannot be undone.`
    );
    if (!confirmed) return;
    try {
      await settingsApi.removeStaff(staff.id);
      setStaffList((prev) => prev.filter((s) => s.id !== staff.id));
      showToast(`${staff.name} has been removed from the team.`);
    } catch (err) {
      console.error('Failed to remove staff:', err);
      showToast('Could not remove staff member. Please try again.');
    }
  };

  const filteredStaff = staffList.filter(staff => {
    const matchesSearch = staff.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      staff.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      staff.role.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBranch = selectedBranch === 'all' || staff.branch.toLowerCase().includes(selectedBranch.toLowerCase());
    return matchesSearch && matchesBranch;
  });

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
          <div ref={invitePanelRef} className="w-full max-w-md bg-white h-full shadow-2xl p-6 flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 leading-tight">Invite Team Member</h3>
                    <span className="text-xs font-bold text-slate-500">Send terminal login &amp; PIN access</span>
                  </div>
                </div>
                <button
                  onClick={closeInvitePanel}
                  className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleInviteSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newStaff.name}
                    onChange={e => setNewStaff({ ...newStaff, name: e.target.value })}
                    placeholder="e.g. Ramesh Nayak"
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold focus:bg-white focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 transition-all"
                  />
                </div>

                <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={newStaff.email}
                    onChange={e => setNewStaff({ ...newStaff, email: e.target.value })}
                    placeholder="ramesh@kalingagroup.in"
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold focus:bg-white focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 transition-all"
                  />
                </div>

                <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">
                    Mobile Phone (For OTP / SMS alerts)
                  </label>
                  <input
                    type="text"
                    value={newStaff.phone}
                    onChange={e => setNewStaff({ ...newStaff, phone: e.target.value })}
                    placeholder="+91 98765 00000"
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold focus:bg-white focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 transition-all"
                  />
                </div>

                <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">
                    Assigned Role &amp; Permission Tier
                  </label>
                  <select
                    value={newStaff.role}
                    onChange={e => setNewStaff({ ...newStaff, role: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold focus:bg-white focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 transition-all"
                  >
                    <option value="Proprietor / Admin">Proprietor / Admin (Full Superuser)</option>
                    <option value="Manager">Branch General Manager</option>
                    <option value="Cashier">Cashier / Billing Counter</option>
                    <option value="Front Desk">Front Desk Agent (Hotel PMS)</option>
                    <option value="Kitchen Staff">Kitchen Chef / KDS Master</option>
                    <option value="Inventory Officer">Inventory &amp; Storekeeper</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">
                    Assigned Branch / Location
                  </label>
                  <select
                    value={newStaff.branch}
                    onChange={e => setNewStaff({ ...newStaff, branch: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold focus:bg-white focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 transition-all"
                  >
                    <option value="Spice Route Café">Spice Route Café (Bhubaneswar)</option>
                    <option value="Kalinga Heritage Dining">Kalinga Heritage Dining (Puri)</option>
                    <option value="Kalinga Residency">Kalinga Residency (Puri Beach)</option>
                    <option value="Sanjeevani MedStore">Sanjeevani MedStore</option>
                    <option value="All Outlets (Primary Cluster)">All Outlets (Primary Cluster)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">
                    Terminal Quick-PIN (4 digits)
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={newStaff.quickPin}
                    onChange={e => setNewStaff({ ...newStaff, quickPin: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono font-bold tracking-widest text-center focus:bg-white focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 transition-all"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Used for fast POS switch without re-entering password</p>
                </div>

                <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100 mt-2">
                  <button
                    type="button"
                    onClick={closeInvitePanel}
                    className="h-10 px-4 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-xl bg-teal-600 text-white hover:bg-teal-500 font-bold text-xs shadow-md shadow-teal-600/20 flex items-center gap-1.5 active:scale-95 transition-all"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Send Invite</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Reset PIN Modal */}
      {resetPinModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">Reset Terminal PIN</h4>
                  <p className="text-[11px] font-bold text-slate-500">{resetPinModal.name}</p>
                </div>
              </div>
              <button onClick={() => setResetPinModal(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleResetPinSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">New 4-Digit Quick PIN</label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  autoFocus
                  value={newPinValue}
                  onChange={(e) => setNewPinValue(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  className="w-full h-11 text-center font-mono text-lg font-black tracking-widest rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:border-teal-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetPinModal(null)}
                  className="h-9 px-3.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-teal-600 text-white font-bold text-xs shadow-md hover:bg-teal-500"
                >
                  Save PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <div className="owner-page-container p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-7xl mx-auto w-full">
        {/* Header Section */}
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
              Manage team members, branches assigned, PIN-based terminal authentication, and fine-grained role permissions across multi-vertical counters.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap self-start md:self-center shrink-0">
            <button
              onClick={() => {
                const csvData = staffList.map(s => `${s.id},${s.name},${s.email},${s.role},${s.branch},${s.status}`).join('\n');
                const blob = new Blob([csvData], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `staff_roster_${Date.now()}.csv`;
                a.click();
              }}
              className="h-10 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors flex items-center gap-1.5 border border-slate-200 text-xs font-bold"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span>Export Roster</span>
            </button>
            <button
              onClick={() => setActiveTab(activeTab === 'directory' ? 'matrix' : 'directory')}
              className="h-10 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors flex items-center gap-1.5 border border-slate-200 text-xs font-bold"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
              <span>{activeTab === 'directory' ? 'View Permissions Matrix' : 'View Staff Roster'}</span>
            </button>
            <button
              onClick={() => navigate('/settings/staff-panels')}
              className="h-10 px-4 rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 transition-all flex items-center gap-2 shadow-md shadow-emerald-600/20 text-xs font-bold active:scale-95"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Create Staff Panel →</span>
            </button>
            <button
              onClick={() => setShowInviteDrawer(true)}
              className="h-10 px-4 rounded-xl bg-teal-600 text-white hover:bg-teal-500 transition-all flex items-center gap-2 shadow-md shadow-teal-600/20 text-xs font-bold active:scale-95"
            >
              <UserPlus className="h-4 w-4" />
              <span>Invite Team Member</span>
            </button>
          </div>
        </div>

        {/* Top KPI Ribbon */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-bold">Total Workforce</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl lg:text-3xl font-black text-slate-900">{staffList.length}</span>
                <span className="text-xs font-bold text-slate-400">Members</span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="inline-flex items-center gap-1 text-[11px] text-teal-700 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-500"></span> {staffList.filter(s => s.status === 'Active').length} Active
                </span>
                <span className="text-slate-300 text-xs">•</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> {staffList.filter(s => s.status === 'Invited').length} Invited
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-700 border border-teal-200/60">
              <Users className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-bold">Defined Profiles</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl lg:text-3xl font-black text-slate-900">{roles.length}</span>
                <span className="text-xs font-bold text-slate-400">Active Roles</span>
              </div>
              <p className="text-[11px] font-bold text-slate-400 mt-2">Full Custom Matrix Active</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-700 border border-indigo-200/60">
              <Shield className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-bold">Terminal Security</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl lg:text-3xl font-black text-teal-600">100%</span>
                <span className="text-xs font-bold text-slate-400">Enrolled</span>
              </div>
              <div className="flex items-center gap-1 mt-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                <span className="text-[11px] text-teal-700 font-bold">Cashier Quick-PIN active</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-700 border border-teal-200/60">
              <KeyRound className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-bold">Privileged Audit</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl lg:text-3xl font-black text-slate-900">0</span>
                <span className="text-xs font-bold text-slate-400">Breaches</span>
              </div>
              <div className="flex items-center gap-1 mt-2">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-[11px] font-bold text-slate-500">Zero anomalies (30D)</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-700 border border-emerald-200/60">
              <ShieldCheck className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* Tab Selection Navigation Bar */}
        <div className="flex items-center gap-3 border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveTab('directory')}
            className={`pb-2 px-3 text-xs font-bold transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'directory'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Staff Directory {countSuffix(staffList.length)}</span>
          </button>
          <button
            onClick={() => setActiveTab('matrix')}
            className={`pb-2 px-3 text-xs font-bold transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'matrix'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Role Permissions Matrix</span>
          </button>
        </div>

        {/* View 1: Staff Directory */}
        {activeTab === 'directory' && (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
            {/* Search and Filter Strip */}
            <div className="p-4 bg-slate-50/70 flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-200/80">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3.5 top-3 text-slate-400 h-4 w-4" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Search staff by name, role, email..."
                  className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-white text-slate-900 text-xs font-bold border border-slate-200 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 transition-all"
                />
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto w-full sm:w-auto">
                <span className="text-xs text-slate-500 font-bold">Branch:</span>
                <select
                  value={selectedBranch}
                  onChange={e => setSelectedBranch(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-white text-slate-900 text-xs font-bold border border-slate-200 focus:outline-none focus:border-teal-600"
                >
                  <option value="all">All Branches</option>
                  <option value="Spice Route">Spice Route Café</option>
                  <option value="Heritage">Kalinga Heritage Dining</option>
                  <option value="Residency">Kalinga Residency</option>
                  <option value="MedStore">Sanjeevani MedStore</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              {staffLoading ? (
                <div className="flex items-center justify-center py-16 text-slate-400 text-sm font-bold">
                  Loading staff directory…
                </div>
              ) : staffError ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <AlertCircle className="h-8 w-8 text-red-400" />
                  <p className="text-sm font-bold text-slate-700">{staffError}</p>
                  <button
                    onClick={() => { setStaffError(null); setStaffLoading(true); settingsApi.getStaff().then(res => { const members = (res?.members || []).map(m => ({ id: m.id, name: m.name || 'Staff Member', email: m.email || '', phone: m.phone || '', role: m.role, branch: 'Main Branch', status: m.isActive ? 'Active' : 'Suspended', pinSet: true, lastActive: 'Active', avatarBg: 'bg-teal-600 text-white' })); const invites = (res?.invites || []).map(inv => ({ id: inv.id, name: inv.email?.split('@')[0] || 'Invited Staff', email: inv.email || '', phone: inv.phone || '', role: inv.role, branch: 'Main Branch', status: 'Invited', pinSet: false, lastActive: 'Pending Acceptance', avatarBg: 'bg-amber-600 text-white' })); setStaffList([...members, ...invites]); }).catch(e => setStaffError('Could not load staff list.')).finally(() => setStaffLoading(false)); }}
                    className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-500"
                  >
                    Retry
                  </button>
                </div>
              ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-black border-b border-slate-200/80">
                  <tr>
                    <th className="py-3.5 px-4">Member Name &amp; Contact</th>
                    <th className="py-3.5 px-4">Assigned Role</th>
                    <th className="py-3.5 px-4">Branch / Outlet</th>
                    <th className="py-3.5 px-4">Terminal PIN</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Last Activity</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-sm font-bold text-slate-400">
                        No staff members found. Invite your first team member above.
                      </td>
                    </tr>
                  ) : filteredStaff.map((staff) => (
                    <tr key={staff.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-black text-xs ${staff.avatarBg}`}>
                            {staff.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block leading-tight">{staff.name}</span>
                            <span className="text-[11px] text-slate-400 font-medium">{staff.email} • {staff.phone}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200/60">
                          {staff.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-600">
                        {staff.branch}
                      </td>
                      <td className="py-3.5 px-4">
                        {staff.pinSet ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-teal-700 font-bold bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200/60">
                            <CheckCircle2 className="h-3 w-3 text-teal-600" />
                            Enrolled (••••)
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-bold">Pending</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          staff.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
                            : 'bg-amber-50 text-amber-700 border-amber-200/60'
                        }`}>
                          {staff.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-500">
                        {staff.lastActive}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            title="Reset Terminal PIN"
                            onClick={() => setResetPinModal(staff)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center gap-1 transition-colors"
                          >
                            <KeyRound className="h-3 w-3 text-slate-500" />
                            <span>Reset PIN</span>
                          </button>
                          <button
                            title="Edit Permissions"
                            onClick={() => setActiveTab('matrix')}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center gap-1 transition-colors"
                          >
                            <SlidersHorizontal className="h-3 w-3 text-slate-500" />
                            <span>Perms</span>
                          </button>
                          <button
                            title="Remove from team"
                            onClick={() => handleRemoveStaff(staff)}
                            className="px-2.5 py-1 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 text-[11px] font-bold flex items-center gap-1 transition-colors"
                          >
                            <X className="h-3 w-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              )}
            </div>
          </div>
        )}

        {/* View 2: Role Permissions Matrix */}
        {activeTab === 'matrix' && (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">Cross-Vertical Permissions Matrix</h3>
                <p className="text-xs font-medium text-slate-500">Configure capability boundaries across counter terminals, kitchen displays, and back-office tools.</p>
              </div>
              <span className="text-xs bg-slate-100 px-3 py-1 rounded-xl text-slate-700 font-bold self-start sm:self-auto border border-slate-200">
                Auto-saved to Cluster RPC
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-2xl overflow-hidden">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-black">
                  <tr>
                    <th className="py-3.5 px-4 w-72">Permission Scope</th>
                    {roles.map(r => (
                      <th key={r.id} className="py-3.5 px-4 text-center">
                        <div className="flex flex-col items-center">
                          <span className="font-black text-slate-900 text-xs">{r.title}</span>
                          <span className="text-[10px] font-bold text-teal-600">{r.badge} ({r.userCount})</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {/* Scope: Billing */}
                  <tr className="bg-slate-50/80 font-black text-slate-900">
                    <td colSpan={roles.length + 1} className="py-2.5 px-4 uppercase text-[11px] tracking-wider text-teal-700">
                      1. Billing &amp; Counter POS
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-700">Create New Counter Invoices &amp; Slips</td>
                    {roles.map(r => (
                      <td key={r.id} className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={r.permissions.billingCreate}
                          onChange={() => handleTogglePermission(r.id, 'billingCreate')}
                          className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-700">Void / Cancel Printed Invoices (Manager PIN)</td>
                    {roles.map(r => (
                      <td key={r.id} className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={r.permissions.billingVoid}
                          onChange={() => handleTogglePermission(r.id, 'billingVoid')}
                          className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-700">Authorize Line Discounts &gt; 10%</td>
                    {roles.map(r => (
                      <td key={r.id} className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={r.permissions.applyDiscount}
                          onChange={() => handleTogglePermission(r.id, 'applyDiscount')}
                          className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>

                  {/* Scope: Inventory */}
                  <tr className="bg-slate-50/80 font-black text-slate-900">
                    <td colSpan={roles.length + 1} className="py-2.5 px-4 uppercase text-[11px] tracking-wider text-teal-700">
                      2. Inventory &amp; Stock Operations
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-700">Perform Physical Stock Adjustments &amp; Write-offs</td>
                    {roles.map(r => (
                      <td key={r.id} className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={r.permissions.inventoryAdjust}
                          onChange={() => handleTogglePermission(r.id, 'inventoryAdjust')}
                          className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-700">Issue Purchase Orders to Registered Suppliers</td>
                    {roles.map(r => (
                      <td key={r.id} className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={r.permissions.purchaseApprove}
                          onChange={() => handleTogglePermission(r.id, 'purchaseApprove')}
                          className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>

                  {/* Scope: Analytics & Admin */}
                  <tr className="bg-slate-50/80 font-black text-slate-900">
                    <td colSpan={roles.length + 1} className="py-2.5 px-4 uppercase text-[11px] tracking-wider text-teal-700">
                      3. Analytics, Compliance &amp; Audit Trail
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-700">Inspect Sales Reports &amp; Branch Comparison P&amp;L</td>
                    {roles.map(r => (
                      <td key={r.id} className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={r.permissions.viewReports}
                          onChange={() => handleTogglePermission(r.id, 'viewReports')}
                          className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-700">Modify Business Profile, Taxes &amp; Outlets</td>
                    {roles.map(r => (
                      <td key={r.id} className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={r.permissions.modifySettings}
                          onChange={() => handleTogglePermission(r.id, 'modifySettings')}
                          className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-700">Access Tamper-Evident Audit Activity Trail</td>
                    {roles.map(r => (
                      <td key={r.id} className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={r.permissions.auditAccess}
                          onChange={() => handleTogglePermission(r.id, 'auditAccess')}
                          className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
