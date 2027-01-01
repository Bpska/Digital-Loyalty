import { useWorkforce } from '@/modules/workforce/useWorkforce';
import { StaffLink as Link } from '@/shared/components/navigation/StaffLink';
import { useFormGuard } from '@/shared/hooks/useUnsavedWarning';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus,
  ArrowLeft,
  Users,
  CheckCircle2,
  Sparkles,
  Phone,
  User,
  Calendar,
  IndianRupee,
  Briefcase,
  AlertCircle
} from 'lucide-react';
import { salonStaffService } from '../services/salonStaffService';
import {
  sanitizePersonNameInput,
  validatePersonName,
  sanitizeBasicPhoneInput,
  validateBasicPhone,
  validateNumberField,
} from '@/shared/utils/validation';



export default function SalonAddStaffPage() {
  const workforce = useWorkforce();
  const navigate = useNavigate();

  // Form states
  const [name, setName] = useState('');
  const [gender, setGender] = useState('Female');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState(workforce.roles[0]);
  const [baseSalary, setBaseSalary] = useState('25000');
  const [joiningDate, setJoiningDate] = useState(() => new Date().toISOString().slice(0, 10));

  const formGuard = useFormGuard();
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const validate = () => {
    const errs = {};
    const nameErr = validatePersonName(name, 'Staff name');
    if (nameErr) errs.name = nameErr;
    if (!gender) {
      errs.gender = 'Please select gender';
    }
    const ageErr = validateNumberField(age, 'Age', { min: 16, max: 80, integer: true });
    if (ageErr) errs.age = ageErr;
    const phoneErr = validateBasicPhone(phone, 'Phone number');
    if (phoneErr) errs.phone = phoneErr;
    const salErr = validateNumberField(baseSalary, 'Monthly salary', { min: 0, max: 5000000 });
    if (salErr) errs.baseSalary = salErr;
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setIsSubmitting(true);

    try {
      const created = await salonStaffService.addStaff({
        name,
        gender,
        age,
        phone,
        role,
        baseSalary,
        joiningDate
      });

      formGuard.saved();
      setSuccessMsg(`Staff member "${created.name}" created successfully! Redirecting to All Staff...`);
      setTimeout(() => {
        navigate((workforce.basePath + ""), { replace: true });
      }, 700);
    } catch (err) {
      setErrors({ form: err?.message || 'Failed to add staff member' });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="owner-page-container p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6 font-sans">
      {/* ── Header ── */}
      <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-4 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            to={workforce.basePath + ""}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
            title="Back to All Staff"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF3E6] text-[#C25216] border border-[#F5D8BC] text-xs font-extrabold mb-1">
              <UserPlus className="w-3.5 h-3.5" />
              <span>Staff Management Subsection</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Add New {workforce.label} Staff
            </h1>
            <p className="text-xs text-slate-500">
              Register a new employee with their personal details, role, and monthly base salary.
            </p>
          </div>
        </div>

        <Link
          to={workforce.basePath + ""}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all w-fit"
        >
          <Users className="w-3.5 h-3.5" />
          <span>View All Staff</span>
        </Link>
      </div>

      {/* ── Success Alert ── */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* ── Error Alert ── */}
      {errors.form && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errors.form}</span>
        </div>
      )}

      {/* ── Form & Preview Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Card (8 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleSubmit} onChange={formGuard.onChange} noValidate className="space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-2">
              <User className="w-4 h-4 text-rose-500" />
              <span>Staff Personal & Contact Details</span>
            </h2>

            {/* Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Staff Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  maxLength={80}
                  value={name}
                  onChange={(e) => {
                    const cleaned = sanitizePersonNameInput(e.target.value, 80);
                    setName(cleaned);
                    setErrors((prev) => ({
                      ...prev,
                      name: /\d/.test(e.target.value)
                        ? 'Staff name cannot contain numbers.'
                        : cleaned.trim()
                        ? validatePersonName(cleaned, 'Staff name')
                        : '',
                    }));
                  }}
                  placeholder="e.g. Pooja Sharma"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-medium"
                  required
                />
              </div>
              {errors.name && <p className="text-[11px] text-rose-600 font-semibold mt-1">{errors.name}</p>}
            </div>

            {/* Gender & Age */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Gender <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {['Female', 'Male', 'Other'].map((g) => {
                    const active = gender === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                          active
                            ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
                {errors.gender && <p className="text-[11px] text-rose-600 font-semibold mt-1">{errors.gender}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Age (Years) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="16"
                  max="80"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g. 26"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-medium"
                  required
                />
                {errors.age && <p className="text-[11px] text-rose-600 font-semibold mt-1">{errors.age}</p>}
              </div>
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Phone Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400 font-mono">+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={11}
                  value={phone}
                  onChange={(e) => {
                    const cleaned = sanitizeBasicPhoneInput(e.target.value, 11);
                    setPhone(cleaned);
                    setErrors((prev) => ({
                      ...prev,
                      phone: cleaned ? validateBasicPhone(cleaned, 'Phone number') : '',
                    }));
                  }}
                  placeholder="10 or 11 digits"
                  className="w-full pl-11 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-mono font-medium"
                  required
                />
              </div>
              {errors.phone && <p className="text-[11px] text-rose-600 font-semibold mt-1">{errors.phone}</p>}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-purple-500" />
                <span>Role & Compensation</span>
              </h2>
            </div>

            {/* Role & Base Salary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Designation / Role <span className="text-rose-500">*</span>
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-medium"
                >
                  {workforce.roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Monthly Base Salary (₹) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-500">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={baseSalary}
                    onChange={(e) => setBaseSalary(e.target.value)}
                    placeholder="25000"
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-mono font-bold"
                    required
                  />
                </div>
                {errors.baseSalary && <p className="text-[11px] text-rose-600 font-semibold mt-1">{errors.baseSalary}</p>}
              </div>
            </div>

            {/* Joining Date */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Joining Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="date"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-medium"
                />
              </div>
            </div>

            {/* Submit CTA */}
            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => navigate((workforce.basePath + ""))}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white text-xs font-extrabold shadow-md shadow-rose-500/20 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
              >
                <UserPlus className="w-4 h-4" />
                <span>{isSubmitting ? 'Saving Staff...' : 'Add Staff Member'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Live Staff Badge Preview (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#FFFDFB] rounded-3xl border border-[#EFE2D3] shadow-[0_4px_18px_rgba(74,35,15,0.04)] overflow-hidden">
            <div
              style={{
                backgroundColor: 'var(--cafe-dark-card-bg, #0D0D0D)',
                color: 'var(--cafe-dark-card-text, #FFFFFF)',
              }}
              className="px-6 py-3.5 flex items-center justify-between"
            >
              <span className="text-[10px] uppercase font-extrabold tracking-widest flex items-center gap-1.5 opacity-90">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Staff Profile Card Preview</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-400/30">
                Active Staff
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-center gap-4">
                <div
                  style={{
                    backgroundColor: 'var(--cafe-accent, #111111)',
                    color: 'var(--cafe-accent-text, #FFFFFF)',
                  }}
                  className="w-14 h-14 rounded-2xl font-extrabold text-xl flex items-center justify-center shadow-sm shrink-0"
                >
                  {(name.trim()[0] || 'S').toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-[#2B1409] truncate">
                    {name.trim() || 'Staff Name'}
                  </h3>
                  <p className="text-xs text-[#C25216] font-bold truncate">{role}</p>
                  <p className="text-[11px] text-[#7D6252] font-mono mt-0.5">
                    {phone ? `+91 ${phone}` : '+91 98765 00000'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#F2E6DA] text-xs">
                <div className="p-3 rounded-xl bg-[#FAF4EC] border border-[#E8D7C6]">
                  <p className="text-[10px] text-[#7D6252] font-bold uppercase">Gender & Age</p>
                  <p className="font-extrabold text-[#2B1409] mt-0.5">
                    {gender} • {age ? `${age} yrs` : '26 yrs'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF4EC] border border-[#E8D7C6]">
                  <p className="text-[10px] text-[#7D6252] font-bold uppercase">Base Salary</p>
                  <p className="font-extrabold text-[#15803D] mt-0.5">
                    ₹{parseInt(baseSalary, 10) ? parseInt(baseSalary, 10).toLocaleString('en-IN') : '25,000'}/mo
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#FAF4EC] border border-[#E8D7C6] text-[11px] text-[#6F5444] flex items-center justify-between">
                <span className="font-semibold">Date of Joining:</span>
                <span className="font-extrabold text-[#2B1409] font-mono">{joiningDate || 'Today'}</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFF3E6] border border-[#F5D8BC] text-xs text-[#2B1409] space-y-1">
            <p className="font-extrabold flex items-center gap-1.5 text-[#C25216]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Direct Payroll Integration</span>
            </p>
            <p className="text-[11px] text-[#6F5444] leading-relaxed">
              Once added, this staff member will automatically appear in <strong>All Staff</strong>, <strong>Staff Attendance</strong>, and <strong>Staff Salary</strong> with month-wise auto calculation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
