import { useWorkforce } from '@/modules/workforce/useWorkforce';
import { StaffLink as Link } from '@/shared/components/navigation/StaffLink';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Phone,
  Calendar,
  IndianRupee,
  Briefcase,
  CheckCircle2,
  Trash2,
  CalendarCheck,
  ChevronRight,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { salonStaffService, formatMonthKey } from '../services/salonStaffService';
import { useAuthStore } from '@/shared/store/authStore';

/** Matches a job title to the closest login role. */
const loginRole = (jobTitle = '') => {
  const title = jobTitle.toLowerCase();
  if (/\bhr\b|human resource/.test(title)) return 'HR';
  const match = [['manager', 'MANAGER'], ['chef', 'CHEF'], ['barista', 'BARISTA'], ['waiter', 'WAITER'], ['cashier', 'CASHIER'], ['accountant', 'ACCOUNTANT']].find(([word]) => title.includes(word));
  return match ? match[1] : 'STAFF';
};

export default function SalonAllStaffPage() {
  const workforce = useWorkforce();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const canGiveLogin = workforce.kind === 'CAFE' && (user?.staffPanel
    ? user.staffPanel.allowedItems?.includes('create-staff-panel')
    : ['OWNER', 'ADMIN'].includes(user?.membershipRole));
  // The login form opens with this person's details, so nothing is typed twice.
  const giveLogin = (staff) => navigate('/settings/staff-panels', {
    state: { newLogin: { staffRecordId: staff.id, staffName: staff.name, phone: staff.phone || '', roleTag: loginRole(staff.role) } },
  });
  const [staffList, setStaffList] = useState([]);
  const [searchQuery, setSearchQuery] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [currentMonthKey] = useState(() => formatMonthKey(new Date()));

  const loadStaff = async () => {
    const local = salonStaffService.getAllStaff();
    if (local && local.length > 0) {
      setStaffList(local);
    }
    const live = await salonStaffService.fetchLiveStaff();
    if (live && Array.isArray(live)) {
      setStaffList(live);
    }
  };

  useEffect(() => {
    workforce.run(loadStaff);
    const handleStorage = () => {
      const local = salonStaffService.getAllStaff();
      setStaffList(local);
    };
    window.addEventListener('salon_staff_changed', handleStorage);
    const interval = setInterval(() => workforce.run(loadStaff), 60000);
    return () => {
      clearInterval(interval);
      window.removeEventListener('salon_staff_changed', handleStorage);
    };
  }, []);

  const handleDelete = (id, name) => workforce.run(async () => {
    if (window.confirm(`Are you sure you want to remove staff member "${name}"?`)) {
      const result = await salonStaffService.deleteStaff(id);
      await loadStaff();
      for (const login of result?.loginsStillOpen || []) {
        if (!window.confirm(`"${login.name}" still has a staff login (${login.email}). Close it too, so they cannot sign in?`)) continue;
        try {
          await salonStaffService.closeLogin(login.panelId);
        } catch {
          window.alert(`The login ${login.email} could not be closed. Ask the owner to remove it in Staff Login Panels.`);
        }
      }
    }
  });

  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.phone.includes(searchQuery) ||
        (s.role || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchGender = genderFilter === 'ALL' || s.gender === genderFilter;
      return matchSearch && matchGender;
    });
  }, [staffList, searchQuery, genderFilter]);

  const totalPayroll = useMemo(() => {
    return staffList.reduce((acc, s) => acc + (parseFloat(s.baseSalary) || 0), 0);
  }, [staffList]);

  return (
    <div className="w-full space-y-5 pb-12 font-sans">
      {/* ── Top Header ── */}
      <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-4 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF3E6] text-[#C25216] border border-[#F5D8BC] text-xs font-extrabold mb-1">
            <Users className="w-3.5 h-3.5" />
            <span>Staff Directory</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            All {workforce.label} Staff
          </h1>
          <p className="text-xs text-slate-500">
            Manage your team with attendance and salary shortcuts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={workforce.basePath + "/attendance"}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all"
          >
            <CalendarCheck className="w-4 h-4 text-emerald-600" />
            <span>Staff Attendance</span>
          </Link>
          <Link
            to={workforce.basePath + "/salary"}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all"
          >
            <IndianRupee className="w-4 h-4 text-blue-600" />
            <span>Staff Salary</span>
          </Link>
          <Link
            to={workforce.basePath + "/new"}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white text-xs font-extrabold shadow-md shadow-rose-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Staff</span>
          </Link>
        </div>
      </div>

      {/* ── Quick Metrics ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Total Staff</span>
            <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{staffList.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Active Status</span>
            <p className="text-2xl font-extrabold text-emerald-600 mt-0.5">
              {staffList.filter((s) => s.status === 'ACTIVE').length} Active
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Monthly Payroll</span>
            <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
              ₹{totalPayroll.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search staff by name, role or phone..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-medium"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">Gender:</span>
          {['ALL', 'Female', 'Male'].map((g) => (
            <button
              key={g}
              onClick={() => setGenderFilter(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                genderFilter === g
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* ── Staff List ── */}
      {filteredStaff.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 mx-auto flex items-center justify-center">
            <Users className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-slate-900">No Staff Members Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery
                ? 'No staff member matches your search filter.'
                : 'You have not added any staff members yet. Add your first staff member to begin.'}
            </p>
          </div>
          <Link
            to={workforce.basePath + "/new"}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold shadow-md shadow-rose-500/20 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add First Staff Member</span>
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Staff Member</th>
                  <th className="py-3.5 px-4">Gender & Age</th>
                  <th className="py-3.5 px-4">Phone Number</th>
                  <th className="py-3.5 px-4">Role / Designation</th>
                  <th className="py-3.5 px-4 text-right">Base Salary</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredStaff.map((staff) => (
                  <tr key={staff.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Name & Avatar */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white font-extrabold flex items-center justify-center shrink-0 text-sm shadow-xs">
                          {staff.name.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900">{staff.name}</p>
                          <p className="text-[11px] text-slate-400">Joined: {staff.joiningDate || '2026'}</p>
                        </div>
                      </div>
                    </td>

                    {/* Gender & Age */}
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <span className="font-bold">{staff.gender}</span>
                        <span className="text-slate-400">•</span>
                        <span>{staff.age} yrs</span>
                      </span>
                    </td>

                    {/* Phone */}
                    <td className="py-3.5 px-4 font-mono text-slate-800 font-semibold">
                      +91 {staff.phone}
                    </td>

                    {/* Role */}
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold text-[11px]">
                        <Briefcase className="w-3 h-3 text-rose-500" />
                        <span>{staff.role}</span>
                      </span>
                    </td>

                    {/* Base Salary */}
                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 font-mono">
                      Rs. {(staff.baseSalary || 0).toLocaleString('en-IN')}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>Active</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`${workforce.basePath}/attendance?staffId=${staff.id}`}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 transition-colors"
                          title="View / Mark Attendance"
                        >
                          <CalendarCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Attendance</span>
                        </Link>
                        <Link
                          to={`${workforce.basePath}/salary/${staff.id}`}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center gap-1 transition-colors"
                          title="View Salary Details & Slip"
                        >
                          <IndianRupee className="w-3.5 h-3.5 text-rose-600" />
                          <span>Salary</span>
                        </Link>
                        {canGiveLogin && (
                          <button
                            type="button"
                            onClick={() => giveLogin(staff)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold"
                            title="Let this person sign in"
                          >
                            Give login
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(staff.id, staff.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Remove Staff"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
