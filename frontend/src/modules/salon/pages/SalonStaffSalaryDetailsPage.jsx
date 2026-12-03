import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  ArrowLeft,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Download,
  CreditCard,
  User,
  Phone,
  Briefcase,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  FileText,
  Printer
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import {
  salonStaffService,
  formatMonthKey,
  parseMonthKey,
  getDaysInMonth
} from '../services/salonStaffService';

export default function SalonStaffSalaryDetailsPage() {
  const { staffId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const queryMonth = searchParams.get('month');
  const [currentMonthKey, setCurrentMonthKey] = useState(() => queryMonth || formatMonthKey(new Date()));
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [payrollError, setPayrollError] = useState('');
  const [savingPayroll, setSavingPayroll] = useState(false);
  const [loadingPayroll, setLoadingPayroll] = useState(true);

  useEffect(() => {
    let active = true;
    setLoadingPayroll(true);
    Promise.all([
      salonStaffService.fetchLiveStaff(),
      salonStaffService.fetchLiveAttendance(currentMonthKey),
      salonStaffService.fetchLiveSalaryPayments(),
    ]).then(() => {
      if (active) setRefreshTrigger((value) => value + 1);
    }).catch((error) => {
      if (active) setPayrollError(error.message || 'Could not load payroll.');
    }).finally(() => {
      if (active) setLoadingPayroll(false);
    });
    return () => { active = false; };
  }, [staffId, currentMonthKey]);

  const monthInfo = useMemo(() => parseMonthKey(currentMonthKey), [currentMonthKey]);

  const staff = useMemo(() => {
    return salonStaffService.getStaffById(staffId);
  }, [staffId, refreshTrigger]);

  const salaryRecord = useMemo(() => {
    if (!staffId) return null;
    return salonStaffService.getSalaryRecord(staffId, currentMonthKey);
  }, [staffId, currentMonthKey, refreshTrigger]);

  const attendanceMap = useMemo(() => {
    if (!staffId) return {};
    return salonStaffService.getStaffAttendance(staffId, currentMonthKey);
  }, [staffId, currentMonthKey, refreshTrigger]);

  const daysInMonth = useMemo(() => {
    return getDaysInMonth(monthInfo.year, monthInfo.monthIndex);
  }, [monthInfo]);

  // Month navigation
  const handlePrevMonth = () => {
    const d = new Date(monthInfo.year, monthInfo.monthIndex - 1, 1);
    const newKey = formatMonthKey(d);
    setCurrentMonthKey(newKey);
    setSearchParams({ month: newKey });
  };

  const handleNextMonth = () => {
    const d = new Date(monthInfo.year, monthInfo.monthIndex + 1, 1);
    const newKey = formatMonthKey(d);
    setCurrentMonthKey(newKey);
    setSearchParams({ month: newKey });
  };

  const savePayroll = async (operation) => {
    if (!staffId || savingPayroll) return;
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

  const handleDisbursePayment = () => savePayroll(() =>
    salonStaffService.recordPayment(staffId, currentMonthKey, {
      paymentMethod: paymentMode,
      notes: paymentNotes || `Full salary disbursed for ${monthInfo.label}`,
    }),
  );

  const handleRevertPayment = () => {
    if (window.confirm('Revert salary status to Pending?')) {
      return savePayroll(() => salonStaffService.markSalaryPending(staffId, currentMonthKey));
    }
  };

  // ── GENERATE CLEAN SALARY SLIP PDF ────────────────────────
  const handleDownloadSlipPDF = () => {
    if (!salaryRecord || !staff) return;

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Colors
      const primaryColor = [225, 29, 72]; // Rose-600
      const slateDark = [15, 23, 42]; // Slate-900
      const textMuted = [100, 116, 139]; // Slate-500
      const borderLine = [226, 232, 240];

      // Outer border
      doc.setDrawColor(...borderLine);
      doc.setLineWidth(0.4);
      doc.roundedRect(10, 10, 190, 277, 4, 4);

      // Header Banner
      doc.setFillColor(254, 242, 242); // Rose-50
      doc.roundedRect(14, 14, 182, 32, 3, 3, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(...primaryColor);
      doc.text('LUXE SALON & SPA', 20, 24);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...textMuted);
      doc.text('Official Monthly Staff Salary Statement & Pay Slip', 20, 29);
      doc.text('Indiranagar 100ft Road, Bengaluru, Karnataka • Phone: +91 98765 43210', 20, 34);

      // Month Tag
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...slateDark);
      doc.text(`PAY PERIOD: ${monthInfo.label.toUpperCase()}`, 130, 24);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...textMuted);
      doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, 130, 29);

      // Staff Details Box
      let y = 54;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...slateDark);
      doc.text('STAFF EMPLOYEE DETAILS', 16, y);

      y += 4;
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(14, y, 182, 28, 2, 2, 'F');
      doc.setDrawColor(...borderLine);
      doc.roundedRect(14, y, 182, 28, 2, 2, 'D');

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...slateDark);
      doc.text(`Employee Name:`, 18, y + 8);
      doc.setFont('helvetica', 'normal');
      doc.text(staff.name, 50, y + 8);

      doc.setFont('helvetica', 'bold');
      doc.text(`Designation:`, 18, y + 16);
      doc.setFont('helvetica', 'normal');
      doc.text(staff.role, 50, y + 16);

      doc.setFont('helvetica', 'bold');
      doc.text(`Gender / Age:`, 18, y + 24);
      doc.setFont('helvetica', 'normal');
      doc.text(`${staff.gender} / ${staff.age} Years`, 50, y + 24);

      doc.setFont('helvetica', 'bold');
      doc.text(`Phone No:`, 110, y + 8);
      doc.setFont('helvetica', 'normal');
      doc.text(`+91 ${staff.phone}`, 140, y + 8);

      doc.setFont('helvetica', 'bold');
      doc.text(`Staff ID:`, 110, y + 16);
      doc.setFont('helvetica', 'normal');
      doc.text(staff.id, 140, y + 16);

      doc.setFont('helvetica', 'bold');
      doc.text(`Date of Joining:`, 110, y + 24);
      doc.setFont('helvetica', 'normal');
      doc.text(staff.joiningDate || '2026', 140, y + 24);

      // Attendance Metrics Summary Box
      y += 36;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...slateDark);
      doc.text('MONTHLY ATTENDANCE SUMMARY', 16, y);

      y += 4;
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(14, y, 182, 22, 2, 2, 'D');

      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...textMuted);
      doc.text('CALENDAR DAYS', 22, y + 7);
      doc.text('DAYS WORKED (CAME)', 65, y + 7);
      doc.text('WEEKLY OFFS', 115, y + 7);
      doc.text('LEAVE / ABSENT DAYS', 150, y + 7);

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...slateDark);
      doc.text(`${salaryRecord.totalDays} Days`, 22, y + 16);
      doc.setTextColor(5, 150, 105); // emerald
      doc.text(`${salaryRecord.presentDays} Days`, 65, y + 16);
      doc.setTextColor(...slateDark);
      doc.text(`${salaryRecord.offDays} Days`, 115, y + 16);
      doc.setTextColor(225, 29, 72); // rose
      doc.text(`${salaryRecord.absentDays} Days`, 150, y + 16);

      // Earnings & Deductions Table
      y += 32;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...slateDark);
      doc.text('SALARY & DEDUCTION PARTICULARS', 16, y);

      y += 4;
      // Table Header
      doc.setFillColor(241, 245, 249);
      doc.rect(14, y, 182, 8, 'F');
      doc.setDrawColor(...borderLine);
      doc.rect(14, y, 182, 8, 'D');

      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...slateDark);
      doc.text('EARNINGS / SALARY COMPONENTS', 18, y + 5.5);
      doc.text('AMOUNT (Rs.)', 85, y + 5.5);
      doc.text('DEDUCTIONS & REASON', 115, y + 5.5);
      doc.text('AMOUNT (Rs.)', 165, y + 5.5);

      y += 8;
      // Row 1: Base Salary vs Leave Deduction
      doc.rect(14, y, 182, 10, 'D');
      doc.setFont('helvetica', 'normal');
      doc.text('Monthly Base Salary', 18, y + 6.5);
      doc.setFont('helvetica', 'bold');
      doc.text(`Rs. ${salaryRecord.baseSalary.toLocaleString('en-IN')}`, 85, y + 6.5);

      doc.setFont('helvetica', 'normal');
      doc.text(`Unpaid Leave (${salaryRecord.absentDays} days @ Rs. ${salaryRecord.perDayRate})`, 115, y + 6.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(225, 29, 72);
      doc.text(`- Rs. ${salaryRecord.deductionAmount.toLocaleString('en-IN')}`, 165, y + 6.5);

      y += 10;
      // Row 2: Per Day Rate Explanation
      doc.rect(14, y, 182, 8, 'D');
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...textMuted);
      doc.setFontSize(7.5);
      doc.text(`Per-Day Rate: Rs. ${salaryRecord.baseSalary} / ${salaryRecord.totalDays} = Rs. ${salaryRecord.perDayRate}/day`, 18, y + 5.5);
      doc.text('Deduction Rate: 100% per unapproved absent day', 115, y + 5.5);

      y += 8;
      // Totals Box
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, 182, 12, 'F');
      doc.rect(14, y, 182, 12, 'D');

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...slateDark);
      doc.text('NET SALARY PAYABLE:', 18, y + 8);

      doc.setFontSize(12);
      doc.setTextColor(5, 150, 105);
      doc.text(`Rs. ${salaryRecord.netSalary.toLocaleString('en-IN')}`, 155, y + 8);

      // Payment Status & Modes
      y += 22;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...slateDark);
      doc.text(`Payment Status: ${salaryRecord.status === 'PAID' ? 'COMPLETED (PAID)' : 'PENDING DISBURSEMENT'}`, 18, y);
      if (salaryRecord.status === 'PAID' && salaryRecord.paymentMethod) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...textMuted);
        doc.text(`Payment Method: ${salaryRecord.paymentMethod}  |  Date: ${salaryRecord.paidAt ? new Date(salaryRecord.paidAt).toLocaleDateString('en-IN') : 'Confirmed'}`, 18, y + 5);
      }

      // Signatures
      y = 250;
      doc.setDrawColor(203, 213, 225);
      doc.line(20, y, 70, y);
      doc.line(130, y, 180, y);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...textMuted);
      doc.text('Employee Signature', 28, y + 5);
      doc.text('Salon Owner / Authorized Signatory', 130, y + 5);

      // Download trigger
      doc.save(`Salary_Slip_${staff.name.replace(/\s+/g, '_')}_${monthInfo.monthName}_${monthInfo.year}.pdf`);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      alert('Could not generate PDF: ' + err.message);
    }
  };

  if (loadingPayroll) return <p role="status" className="p-6 text-sm">Loading salary details…</p>;

  if (!staff || !salaryRecord) {
    return (
      <div className="p-8 text-center max-w-xl mx-auto space-y-4">
        <h2 className="text-lg font-bold text-slate-800">Staff Member Not Found</h2>
        <p className="text-xs text-slate-500">
          The requested staff record does not exist or has been removed.
        </p>
        <Link
          to="/salon/staff/salary"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Staff Salary</span>
        </Link>
      </div>
    );
  }

  const isPaid = salaryRecord.status === 'PAID';

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6 font-sans">
      {payrollError && <p role="alert" className="text-sm text-rose-700">{payrollError}</p>}
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            to="/salon/staff/salary"
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
            title="Back to Staff Salary"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-xs font-bold mb-1">
              <IndianRupee className="w-3.5 h-3.5" />
              <span>Staff Salary Statement & Attendance Breakdown</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {staff.name}'s Salary Details
            </h1>
            <p className="text-xs text-slate-500">
              Detailed breakdown of month attendance, days worked, leave deductions, and net monthly payout.
            </p>
          </div>
        </div>

        {/* Month Navigator & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-2xl p-1 shadow-xs">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-xs font-extrabold text-slate-800 min-w-[110px] text-center font-mono">
              {monthInfo.label}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleDownloadSlipPDF}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold shadow-sm transition-all"
          >
            <Download className="w-4 h-4 text-rose-400" />
            <span>Download Salary Slip (PDF)</span>
          </button>
        </div>
      </div>

      {/* ── Employee Card & Big Payout Hero ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Employee Info (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white font-extrabold text-xl flex items-center justify-center shadow-md shadow-rose-500/20">
                {staff.name.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">{staff.name}</h3>
                <p className="text-xs text-rose-600 font-bold">{staff.role}</p>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">+91 {staff.phone}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
              <div className="p-2.5 rounded-xl bg-slate-50">
                <span className="text-[10px] uppercase font-bold text-slate-400">Gender & Age</span>
                <p className="font-extrabold text-slate-800 mt-0.5">{staff.gender} • {staff.age} yrs</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50">
                <span className="text-[10px] uppercase font-bold text-slate-400">Joining Date</span>
                <p className="font-extrabold text-slate-800 mt-0.5 font-mono">{staff.joiningDate || '2026'}</p>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200/80 text-xs flex items-center justify-between">
            <span className="font-bold text-rose-900">Current Base Salary:</span>
            <span className="text-base font-extrabold text-rose-700 font-mono">
              Rs. {staff.baseSalary.toLocaleString('en-IN')}/mo
            </span>
          </div>
        </div>

        {/* Calculation & Final Net Pay (7 cols) */}
        <div className="lg:col-span-7 bg-gradient-to-br from-slate-900 via-slate-800 to-rose-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-700 flex flex-col justify-between space-y-6 relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-rose-500/20 blur-3xl pointer-events-none" />

          <div className="flex items-center justify-between border-b border-slate-700/80 pb-4">
            <div>
              <span className="text-[10px] uppercase font-extrabold text-rose-400 tracking-wider">
                Salary Formula & Breakdown
              </span>
              <h2 className="text-xl font-extrabold text-white mt-0.5">{monthInfo.label}</h2>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                isPaid
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  : 'bg-amber-500/20 border-amber-400/40 text-amber-300'
              }`}
            >
              {isPaid ? 'Payment Disbursed' : 'Payment Pending'}
            </span>
          </div>

          {/* Breakdown Rows */}
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-700/60">
              <span className="text-slate-300">1. Uploaded Monthly Base Salary:</span>
              <span className="font-extrabold text-white font-mono text-sm">
                Rs. {salaryRecord.baseSalary.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-700/60">
              <span className="text-slate-300">
                2. Days Worked in Month (Days He Came):
              </span>
              <span className="font-extrabold text-emerald-400 font-mono">
                {salaryRecord.presentDays} Days Present (out of {salaryRecord.totalDays})
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-700/60">
              <span className="text-slate-300">
                3. Leave Days Deducted ({salaryRecord.absentDays} days @ Rs. {salaryRecord.perDayRate}/day):
              </span>
              <span className="font-extrabold text-rose-400 font-mono">
                - Rs. {salaryRecord.deductionAmount.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div>
                <span className="text-sm font-extrabold text-white">4. Final Net Salary (After Deductions):</span>
                <p className="text-[11px] text-slate-400">Total amount to be paid to staff this month</p>
              </div>
              <span className="text-2xl font-extrabold text-emerald-400 font-mono">
                Rs. {salaryRecord.netSalary.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Day-by-Day Attendance Breakdown Grid for This Month ── */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-rose-500" />
              <span>Day-by-Day Attendance Log ({monthInfo.label})</span>
            </h3>
            <p className="text-xs text-slate-500">
              Visual log showing how many days {staff.name} came, weekly offs, and unpaid leave days.
            </p>
          </div>
          <Link
            to={`/salon/staff/attendance?staffId=${staff.id}`}
            className="text-xs font-bold text-rose-600 hover:underline"
          >
            Edit in Attendance Calendar →
          </Link>
        </div>

        {/* Days Badges Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-10 gap-2">
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const statusKey = attendanceMap[dayNum] || 'UNMARKED';

            const isPresent = statusKey === 'PRESENT';
            const isAbsent = statusKey === 'ABSENT';
            const isOff = statusKey === 'OFF';
            const isHalf = statusKey === 'HALF_DAY';

            const colorClass = isPresent
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : isAbsent
              ? 'bg-rose-50 text-rose-800 border-rose-300 font-bold'
              : isOff
              ? 'bg-slate-100 text-slate-600 border-slate-200'
              : isHalf
              ? 'bg-amber-50 text-amber-800 border-amber-300'
              : 'bg-white text-slate-400 border-slate-200';

            return (
              <div
                key={dayNum}
                className={`p-2 rounded-xl border text-center flex flex-col justify-between ${colorClass}`}
              >
                <span className="text-[10px] text-slate-400 font-bold">Day {dayNum}</span>
                <span className="text-xs font-extrabold mt-0.5">
                  {isPresent ? 'Present' : isAbsent ? 'Absent' : isOff ? 'Weekly Off' : isHalf ? 'Half Day' : '-'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Payment Action Settlement Card ── */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
          <CreditCard className="w-5 h-5 text-blue-600" />
          <span>Payment Disbursement & Clearance</span>
        </h3>

        {isPaid ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h4 className="text-sm font-extrabold text-emerald-900">
                  Salary Disbursed for {monthInfo.label}
                </h4>
              </div>
              <p className="text-xs text-emerald-800">
                Payment Method: <strong>{salaryRecord.paymentMethod || 'CASH'}</strong> • Date: {salaryRecord.paidAt ? new Date(salaryRecord.paidAt).toLocaleDateString('en-IN') : 'Confirmed'}
              </p>
              {salaryRecord.notes && (
                <p className="text-[11px] text-emerald-700 italic">Notes: "{salaryRecord.notes}"</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadSlipPDF}
                className="px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors"
              >
                Download Receipt
              </button>
              <button
                disabled={savingPayroll}
                onClick={handleRevertPayment}
                className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-colors"
              >
                Revert to Pending
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <p className="text-xs text-slate-600">
              Disburse the net payable salary of <strong>Rs. {salaryRecord.netSalary.toLocaleString('en-IN')}</strong> to {staff.name} for {monthInfo.label}.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {['UPI', 'CASH', 'BANK_TRANSFER'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMode(m)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                        paymentMode === m
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {m.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Voucher / Payment Notes</label>
                <input
                  type="text"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="e.g. Google Pay ref 847291, Cash handed to staff..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={savingPayroll}
                onClick={handleDisbursePayment}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark Salary as Paid (Rs. {salaryRecord.netSalary.toLocaleString('en-IN')})</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
