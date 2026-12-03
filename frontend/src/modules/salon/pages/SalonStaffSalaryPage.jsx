import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  ChevronLeft,
  ChevronRight,
  Users,
  CheckCircle2,
  Clock,
  ArrowRight,
  CalendarCheck,
  CreditCard,
  FileText,
  Edit2,
  Check,
  AlertCircle
} from 'lucide-react';
import {
  salonStaffService,
  formatMonthKey,
  parseMonthKey
} from '../services/salonStaffService';

export default function SalonStaffSalaryPage() {
  const navigate = useNavigate();
  const [currentMonthKey, setCurrentMonthKey] = useState(() => formatMonthKey(new Date()));
  const [staffList, setStaffList] = useState([]);
  const [editingSalaryId, setEditingSalaryId] = useState(null);
  const [editSalaryValue, setEditSalaryValue] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [payrollError, setPayrollError] = useState('');
  const [savingPayroll, setSavingPayroll] = useState(false);

  const monthInfo = useMemo(() => parseMonthKey(currentMonthKey), [currentMonthKey]);

  useEffect(() => {
    let active = true;
    Promise.all([
      salonStaffService.fetchLiveStaff(),
      salonStaffService.fetchLiveAttendance(currentMonthKey),
      salonStaffService.fetchLiveSalaryPayments(),
    ]).then(([staff]) => {
      if (active) setStaffList(staff);
    }).catch((error) => {
      if (active) setPayrollError(error.message || 'Could not load payroll.');
    });
    return () => { active = false; };
  }, [currentMonthKey, refreshTrigger]);

  const handlePrevMonth = () => {
    const d = new Date(monthInfo.year, monthInfo.monthIndex - 1, 1);
    setCurrentMonthKey(formatMonthKey(d));
  };

  const handleNextMonth = () => {
    const d = new Date(monthInfo.year, monthInfo.monthIndex + 1, 1);
    setCurrentMonthKey(formatMonthKey(d));
  };

  const handleCurrentMonth = () => {
    setCurrentMonthKey(formatMonthKey(new Date()));
  };

  // Compute salary records for all staff in this month
  const salaryRecords = useMemo(() => {
    return staffList.map((s) => {
      return salonStaffService.getSalaryRecord(s.id, currentMonthKey);
    }).filter(Boolean);
  }, [staffList, currentMonthKey, refreshTrigger]);

  // Overall metrics
  const totals = useMemo(() => {
    let gross = 0;
    let deductions = 0;
    let net = 0;
    let paidCount = 0;
    let pendingCount = 0;

    salaryRecords.forEach((r) => {
      gross += r.baseSalary;
      deductions += r.deductionAmount;
      net += r.netSalary;
      if (r.status === 'PAID') paidCount++;
      else pendingCount++;
    });

    return { gross, deductions, net, paidCount, pendingCount };
  }, [salaryRecords]);

  // Handle salary edit
  const startEditSalary = (staffId, currentSalary) => {
    setEditingSalaryId(staffId);
    setEditSalaryValue(String(currentSalary));
  };

  const savePayroll = async (operation) => {
    if (savingPayroll) return;
    setSavingPayroll(true);
    setPayrollError('');
    try {
      await operation();
      setRefreshTrigger((value) => value + 1);
    } catch (error) {
      setPayrollError(error.message || 'Could not save payroll.');
    } finally {
      setSavingPayroll(false);
    }
  };

  const saveEditedSalary = (staffId) => {
    const amount = Number(editSalaryValue);
    if (!editSalaryValue.trim() || !Number.isFinite(amount) || amount < 0) return;
    return savePayroll(async () => {
      await salonStaffService.updateBaseSalary(staffId, amount);
      setEditingSalaryId(null);
    });
  };

  const toggleQuickPayment = (staffId, status) => savePayroll(() =>
    status === 'PAID'
      ? salonStaffService.markSalaryPending(staffId, currentMonthKey)
      : salonStaffService.recordPayment(staffId, currentMonthKey, {
          paymentMethod: 'CASH',
          notes: `Disbursed for ${monthInfo.label}`,
        }),
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 font-sans">
      {payrollError && <p role="alert" className="text-sm text-rose-700">{payrollError}</p>}
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-1">
            <IndianRupee className="w-3.5 h-3.5" />
            <span>Staff Salary Subsection</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Staff Monthly Salary & Payroll
          </h1>
          <p className="text-xs text-slate-500">
            View monthly base salaries, auto-calculated leave deductions, and net payable amounts with full breakdown statements.
          </p>
        </div>

        {/* Month Selector */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-2xl p-1 shadow-xs">
            <button
              onClick={handlePrevMonth}
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-extrabold text-slate-800 min-w-[130px] text-center font-mono">
              {monthInfo.label}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleCurrentMonth}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
          >
            Current Month
          </button>
        </div>
      </div>

      {/* ── Payroll Overview Metrics ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">Total Base Payroll</span>
          <p className="text-2xl font-extrabold text-slate-900 mt-1 font-mono">
            Rs. {totals.gross.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Across {staffList.length} staff members</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-rose-500">Leave Deductions</span>
          <p className="text-2xl font-extrabold text-rose-600 mt-1 font-mono">
            - Rs. {totals.deductions.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Auto-deducted from absent days</p>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
          <span className="text-[11px] font-bold uppercase text-emerald-100">Net Payable Salary</span>
          <p className="text-2xl font-extrabold text-white mt-1 font-mono">
            Rs. {totals.net.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-emerald-100 mt-0.5">Final amount for {monthInfo.monthName}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">Payout Status</span>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            <span className="text-emerald-600">{totals.paidCount} Paid</span>
            <span className="text-slate-400 mx-1.5 font-light">/</span>
            <span className="text-amber-600">{totals.pendingCount} Pending</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Disbursement progress</p>
        </div>
      </div>

      {/* ── Salary Table ── */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs space-y-4 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Staff Salary Sheet — {monthInfo.label}
            </h3>
            <p className="text-xs text-slate-500">
              Update monthly salaries directly or click "View Details" to open the detailed attendance and deductions slip.
            </p>
          </div>
          <Link
            to="/salon/staff/attendance"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all w-fit"
          >
            <CalendarCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Mark / Check Attendance</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-4">Staff Member</th>
                <th className="py-3.5 px-4">Monthly Salary (Uploaded)</th>
                <th className="py-3.5 px-4 text-center">Attendance in Month</th>
                <th className="py-3.5 px-4 text-center">Leave Deduction</th>
                <th className="py-3.5 px-4 text-right">Net Payable Salary</th>
                <th className="py-3.5 px-4 text-center">Payment Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {salaryRecords.map((record) => {
                const isEditing = editingSalaryId === record.staffId;
                const isPaid = record.status === 'PAID';

                return (
                  <tr key={record.staffId} className="hover:bg-slate-50/80 transition-colors">
                    {/* Staff Name & Role */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white font-extrabold flex items-center justify-center shrink-0 text-sm shadow-xs">
                          {record.staffName.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900">{record.staffName}</p>
                          <p className="text-[11px] text-slate-500">{record.staffRole} • +91 {record.phone}</p>
                        </div>
                      </div>
                    </td>

                    {/* Monthly Base Salary (Editable) */}
                    <td className="py-3.5 px-4">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            value={editSalaryValue}
                            onChange={(e) => setEditSalaryValue(e.target.value)}
                            className="w-24 px-2 py-1 rounded-lg border border-rose-400 text-xs font-mono font-bold focus:outline-none"
                            autoFocus
                          />
                          <button
                            disabled={savingPayroll}
                            onClick={() => saveEditedSalary(record.staffId)}
                            className="p-1 rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
                            title="Save"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 group">
                          <span className="font-extrabold text-slate-900 font-mono text-sm">
                            Rs. {record.baseSalary.toLocaleString('en-IN')}
                          </span>
                          <button
                            onClick={() => startEditSalary(record.staffId, record.baseSalary)}
                            className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-slate-700 transition-opacity p-1"
                            title="Edit Monthly Base Salary"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </td>

                    {/* Attendance in Month */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-extrabold text-emerald-700">
                        {record.presentDays} Days Present
                      </span>
                      <span className="text-slate-400 mx-1">/</span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {record.totalDays} Total
                      </span>
                      {record.absentDays > 0 && (
                        <span className="block text-[10px] text-rose-600 font-bold mt-0.5">
                          ({record.absentDays} Leaves Taken)
                        </span>
                      )}
                    </td>

                    {/* Leave Deduction */}
                    <td className="py-3.5 px-4 text-center">
                      {record.deductionAmount > 0 ? (
                        <span className="font-extrabold text-rose-600 font-mono">
                          - Rs. {record.deductionAmount.toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-medium">No Deductions</span>
                      )}
                    </td>

                    {/* Net Payable Salary */}
                    <td className="py-3.5 px-4 text-right">
                      <span className="text-base font-extrabold text-emerald-700 font-mono">
                        Rs. {record.netSalary.toLocaleString('en-IN')}
                      </span>
                    </td>

                    {/* Payment Status */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        disabled={savingPayroll}
                        onClick={() => toggleQuickPayment(record.staffId, record.status)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                          isPaid
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                        }`}
                        title="Click to toggle Paid/Pending"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${isPaid ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        <span>{isPaid ? 'Paid' : 'Pending'}</span>
                      </button>
                    </td>

                    {/* Actions: View Details */}
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/salon/staff/salary/${record.staffId}?month=${currentMonthKey}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white font-extrabold text-xs shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <span>View Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
