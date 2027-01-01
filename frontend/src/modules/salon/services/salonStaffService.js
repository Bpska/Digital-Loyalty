import { httpClient } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';

// Caches support synchronous payroll calculations only. Every write requires database confirmation.
const caches = new Map();
const unwrap = response => response?.data ?? response;
function cache() {
  const user = useAuthStore.getState().user;
  const key = `${user?.businessId || user?.business?.id || ''}:${user?.id || ''}:${JSON.stringify(user?.staffPanel?.allowedItems || [])}`;
  if (!caches.has(key)) caches.set(key, { staff: [], attendance: {}, payments: {}, pendingAttendance: Promise.resolve() });
  return caches.get(key);
}
const api = '/business/workforce';
const notify = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event('salon_staff_changed')); };

export function getDaysInMonth(year, monthIndex) {
  // monthIndex: 0-11
  return new Date(year, monthIndex + 1, 0).getDate();
}

// Helper to format monthKey "YYYY-MM"
export function formatMonthKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function parseMonthKey(monthKey) {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10); // 1-12
  const dateObj = new Date(year, month - 1, 1);
  const monthName = dateObj.toLocaleString('en-IN', { month: 'long' });
  return { year, monthIndex: month - 1, monthName, label: `${monthName} ${year}` };
}


export const salonStaffService = {
  getAllStaff() { return cache().staff; },
  getStaffList() { return this.getAllStaff(); },
  getStaffById(id) { return this.getAllStaff().find(staff => String(staff.id) === String(id)) || null; },
  async fetchCustomerStaff(businessId) {
    const rows = unwrap(await httpClient.get('/customer/salon/staff', { params: { businessId } }));
    return Array.isArray(rows) ? rows.filter(staff => staff.status === 'ACTIVE') : [];
  },
  async fetchLiveStaff() {
    const target = cache();
    const data = unwrap(await httpClient.get(`${api}/staff`));
    if (!Array.isArray(data)) throw new Error('Could not load staff records.');
    if (JSON.stringify(target.staff) !== JSON.stringify(data)) target.staff = data;
    // Reads must not emit change events: dashboard listeners fetch this same data.
    return target.staff;
  },
  async addStaff(data) {
    const target = cache();
    const payload = { name: data.name.trim(), gender: data.gender, age: Number(data.age), phone: data.phone.trim(), role: data.role, baseSalary: Number(data.baseSalary), joiningDate: data.joiningDate, status: 'ACTIVE', specialties: data.specialties || [] };
    const staff = unwrap(await httpClient.post(`${api}/staff`, payload));
    if (!staff?.id) throw new Error('Staff creation was not confirmed.');
    target.staff = [staff, ...target.staff.filter(item => item.id !== staff.id)]; notify(); return staff;
  },
  async updateStaff(id, updates) {
    const target = cache();
    const staff = unwrap(await httpClient.patch(`${api}/staff/${encodeURIComponent(id)}`, updates));
    if (!staff?.id) throw new Error('Staff update was not confirmed.');
    target.staff = target.staff.map(item => item.id === id ? staff : item); notify(); return staff;
  },
  async deleteStaff(id) {
    const target = cache();
    const result = unwrap(await httpClient.delete(`${api}/staff/${encodeURIComponent(id)}`));
    target.staff = target.staff.filter(item => item.id !== id); notify();
    return result;
  },
  closeLogin(panelId) { return httpClient.delete(`/tenancy/staff-panels/${encodeURIComponent(panelId)}`); },
  updateBaseSalary(id, amount) { return this.updateStaff(id, { baseSalary: Number(amount) }); },
  getAllAttendance() { return cache().attendance; },
  getStaffAttendance(staffId, monthKey) { return cache().attendance[`${staffId}_${monthKey}`] || {}; },
  async fetchLiveAttendance(monthKey = formatMonthKey()) {
    const target = cache();
    const data = unwrap(await httpClient.get(`${api}/attendance`, { params: { monthKey } }));
    for (const staff of target.staff) target.attendance[`${staff.id}_${monthKey}`] = {};
    for (const [id, days] of Object.entries(data || {})) target.attendance[`${id}_${monthKey}`] = days;
    return target.attendance;
  },
  saveAttendance(staffId, monthKey, change) {
    const target = cache();
    const task = target.pendingAttendance.catch(() => {}).then(async () => {
      const key = `${staffId}_${monthKey}`;
      const days = typeof change === 'function' ? change(target.attendance[key] || {}) : change;
      await httpClient.post(`${api}/attendance`, { staffId, monthKey, daysData: days });
      target.attendance[key] = days; return days;
    });
    target.pendingAttendance = task;
    return task;
  },
  setDayAttendance(staffId, monthKey, day, status) { return this.saveAttendance(staffId, monthKey, days => ({ ...days, [day]: status })); },
  async fetchLiveSalaryPayments() {
    const target = cache();
    const rows = unwrap(await httpClient.get(`${api}/salaries`));
    const payments = {};
    for (const row of rows || []) {
      const key = `${row.staffId}_${row.monthKey}`;
      if (!payments[key]) payments[key] = { status: 'PAID', paidAmount: row.paidAmount, paidAt: row.paymentDate, paymentMethod: row.paymentMethod, notes: row.notes };
    }
    target.payments = payments;
    return payments;
  },
  getAllSalaryPayments() { return cache().payments; },
  async recordPayment(staffId, monthKey, details = {}) {
    const target = cache();
    const record = this.getSalaryRecord(staffId, monthKey);
    if (!record) throw new Error('Staff member not found.');
    const payment = unwrap(await httpClient.post(`${api}/salaries`, { staffId, monthKey, paidAmount: details.amount ?? record.netSalary, paymentMethod: details.paymentMethod || 'BANK_TRANSFER', notes: details.notes || '' }));
    target.payments[`${staffId}_${monthKey}`] = { status: 'PAID', paidAmount: payment.paidAmount, paidAt: payment.paymentDate, paymentMethod: payment.paymentMethod, notes: payment.notes };
    return payment;
  },
  async markSalaryPending(staffId, monthKey) {
    const target = cache();
    await httpClient.delete(`${api}/salaries/${encodeURIComponent(staffId)}/${encodeURIComponent(monthKey)}`);
    delete target.payments[`${staffId}_${monthKey}`];
  },
  calculateAttendanceStats(staffId, monthKey) {
    const [yearStr, monthStr] = monthKey.split('-');
    const year = parseInt(yearStr, 10);
    const monthIndex = parseInt(monthStr, 10) - 1;
    const totalDaysInMonth = getDaysInMonth(year, monthIndex);
    const attendance = this.getStaffAttendance(staffId, monthKey);

    let presentDays = 0;
    let absentDays = 0;
    let halfDays = 0;
    let offDays = 0;
    let unmarkedDays = 0;

    for (let day = 1; day <= totalDaysInMonth; day++) {
      const st = attendance[day] || 'UNMARKED';
      if (st === 'PRESENT') presentDays++;
      else if (st === 'ABSENT') absentDays++;
      else if (st === 'HALF_DAY') halfDays++;
      else if (st === 'OFF') offDays++;
      else unmarkedDays++;
    }

    const effectivePresentDays = presentDays + halfDays * 0.5;
    const totalWorkingDays = Math.max(1, totalDaysInMonth - offDays);
    const attendancePercentage = totalWorkingDays > 0 ? Math.min(100, Math.round((effectivePresentDays / totalWorkingDays) * 100)) : 0;

    return {
      totalDaysInMonth,
      presentDays,
      absentDays,
      halfDays,
      offDays,
      unmarkedDays,
      effectivePresentDays,
      totalWorkingDays,
      attendancePercentage
    };
  },

  getSalaryRecord(staffId, monthKey) {
    const staff = this.getStaffById(staffId);
    if (!staff) return null;

    const stats = this.calculateAttendanceStats(staffId, monthKey);
    const monthlySalary = Number(staff.baseSalary) || 0;
    const totalDays = stats.totalDaysInMonth;
    // Nothing is earned before joining; the joining month is paid for the days from that date.
    const joined = String(staff.joiningDate || '').slice(0, 10);
    const daysBefore = joined.slice(0, 7) > monthKey ? totalDays : joined.slice(0, 7) === monthKey ? Math.max(0, Number(joined.slice(8, 10)) - 1) : 0;
    const baseSalary = Math.round(monthlySalary * ((totalDays - daysBefore) / Math.max(1, totalDays)));

    const perDayRate = totalDays > 0 ? monthlySalary / totalDays : 0;
    const leaveDaysDeducted = stats.absentDays + stats.halfDays * 0.5;
    const deductionAmount = Math.round(leaveDaysDeducted * perDayRate);
    const netSalary = Math.max(0, Math.round(baseSalary - deductionAmount));

    const payments = this.getAllSalaryPayments();
    const paymentKey = `${staffId}_${monthKey}`;
    const payment = payments[paymentKey] || {
      status: 'PENDING',
      paidAt: null,
      paymentMethod: null,
      notes: ''
    };

    return {
      staffId: staff.id,
      staffName: staff.name,
      staffRole: staff.role,
      gender: staff.gender,
      age: staff.age,
      phone: staff.phone,
      monthKey,
      monthLabel: parseMonthKey(monthKey).label,
      baseSalary,
      totalDays,
      presentDays: stats.presentDays,
      halfDays: stats.halfDays,
      absentDays: stats.absentDays,
      offDays: stats.offDays,
      effectivePresentDays: stats.effectivePresentDays,
      perDayRate: Math.round(perDayRate),
      leaveDaysDeducted,
      deductionAmount,
      netSalary,
      status: payment.status,
      paidAt: payment.paidAt,
      paymentMethod: payment.paymentMethod,
      notes: payment.notes
    };
  },

  getSalarySummary(monthKey) {
    const key = monthKey || formatMonthKey();
    const staff = this.getAllStaff();
    const records = staff.map((s) => this.getSalaryRecord(s.id, key)).filter(Boolean);
    const totalNetPayable = records.reduce((sum, r) => sum + (r.netSalary || 0), 0);
    return {
      monthKey: key,
      monthName: parseMonthKey(key).monthName,
      totalNetPayable,
      totalStaff: staff.length,
      paidCount: records.filter((r) => r.status === 'PAID').length,
      pendingCount: records.filter((r) => r.status !== 'PAID').length,
    };
  }
};
