// ── Salon Staff & Attendance & Salary Management Service ──────────
const STORAGE_KEY_STAFF = 'salon_staff_members';
const STORAGE_KEY_ATTENDANCE = 'salon_staff_attendance';
const STORAGE_KEY_PAYMENTS = 'salon_staff_salary_payments';

// Zero hardcoded dummy staff - everything stored in PostgreSQL database
const INITIAL_STAFF = [];

// Helper to get days in month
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

import { httpClient } from '@/core/api/httpClient';
import { useAuthStore } from '@/store/authStore';

const tenantKey = (key) => `${key}:${useAuthStore.getState().user?.businessId || 'none'}`;

export async function callSalonApi(endpoint, options = {}) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  try {
    const method = (options.method || 'GET').toLowerCase();
    const config = {
      method,
      url: cleanEndpoint,
      headers: options.headers,
    };
    if (options.body) {
      config.data = typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
    }
    const response = await httpClient(config);
    return {
      ok: true,
      status: 200,
      json: async () => response?.data ?? response,
    };
  } catch (err) {
    return null;
  }
}

export const salonStaffService = {
  // ── STAFF CRUD ──────────────────────────────────────────
  getAllStaff() {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(tenantKey(STORAGE_KEY_STAFF));
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  getStaffList() {
    return this.getAllStaff();
  },

  async fetchLiveStaff() {
    try {
      const res = await callSalonApi('/business/salon/staff');
      if (res) {
        const live = await res.json();
        if (Array.isArray(live)) {
          if (typeof window !== 'undefined') {
            const oldRaw = localStorage.getItem(tenantKey(STORAGE_KEY_STAFF));
            const newRaw = JSON.stringify(live);
            if (oldRaw !== newRaw) {
              localStorage.setItem(tenantKey(STORAGE_KEY_STAFF), newRaw);
              window.dispatchEvent(new Event('salon_staff_changed'));
            }
          }
          return live;
        }
      }
    } catch (_) {}
    return this.getAllStaff();
  },

  getStaffById(id) {
    const list = this.getAllStaff();
    return list.find((s) => String(s.id) === String(id)) || null;
  },

  async addStaff(data) {
    const list = this.getAllStaff();
    const cleanPayload = {
      name: (data.name || '').trim(),
      gender: data.gender || 'Female',
      age: parseInt(data.age, 10) || 25,
      phone: (data.phone || '').trim(),
      role: (data.role || 'Stylist').trim(),
      baseSalary: data.baseSalary === undefined ? 20000 : Number(data.baseSalary),
      joiningDate: data.joiningDate || new Date().toISOString().slice(0, 10),
      status: data.status || 'ACTIVE',
      specialties: Array.isArray(data.specialties) ? data.specialties : [],
    };

    const response = await httpClient.post('/business/salon/staff', cleanPayload);
    const newStaff = response.data ?? response;
    if (!newStaff?.id) throw new Error('The API did not return the saved staff member.');

    const updated = [newStaff, ...list.filter((s) => s.id !== newStaff.id)];
    if (typeof window !== 'undefined') {
      localStorage.setItem(tenantKey(STORAGE_KEY_STAFF), JSON.stringify(updated));
      window.dispatchEvent(new Event('salon_staff_changed'));
    }

    return newStaff;
  },

  async updateStaff(id, updates) {
    const response = await httpClient.patch(`/business/salon/staff/${id}`, updates);
    const staff = response.data ?? response;
    if (!staff?.id) throw new Error('Salon staff member not found.');
    const updated = this.getAllStaff().map((member) => member.id === id ? staff : member);
    localStorage.setItem(tenantKey(STORAGE_KEY_STAFF), JSON.stringify(updated));
    window.dispatchEvent(new Event('salon_staff_changed'));
    return staff;
  },

  async deleteStaff(id) {
    await httpClient.delete(`/business/salon/staff/${id}`);
    const remaining = this.getAllStaff().filter((member) => member.id !== id);
    localStorage.setItem(tenantKey(STORAGE_KEY_STAFF), JSON.stringify(remaining));
    window.dispatchEvent(new Event('salon_staff_changed'));
  },

  updateBaseSalary(id, newBaseSalary) {
    return this.updateStaff(id, { baseSalary: parseFloat(newBaseSalary) || 0 });
  },

  // ── ATTENDANCE ──────────────────────────────────────────
  getAllAttendance() {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem(tenantKey(STORAGE_KEY_ATTENDANCE));
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  async fetchLiveAttendance(monthKey) {
    const key = monthKey || formatMonthKey();
    try {
      const res = await httpClient.get(`/business/salon/attendance?monthKey=${key}`);
      const live = res?.data ?? res;
      if (live && typeof live === 'object') {
        const all = this.getAllAttendance();
        Object.entries(live).forEach(([staffId, days]) => {
          all[`${staffId}_${key}`] = days;
        });
        if (typeof window !== 'undefined') {
          localStorage.setItem(tenantKey(STORAGE_KEY_ATTENDANCE), JSON.stringify(all));
        }
        return all;
      }
    } catch (_) {}
    return this.getAllAttendance();
  },

  getStaffAttendance(staffId, monthKey) {
    const all = this.getAllAttendance();
    const staffKey = `${staffId}_${monthKey}`;
    return all[staffKey] || {};
  },

  async saveAttendance(staffId, monthKey, daysData) {
    await httpClient.post('/business/salon/attendance', { staffId, monthKey, daysData });
    const all = this.getAllAttendance();
    const staffKey = `${staffId}_${monthKey}`;
    all[staffKey] = { ...all[staffKey], ...daysData };
    localStorage.setItem(tenantKey(STORAGE_KEY_ATTENDANCE), JSON.stringify(all));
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

  // ── SALARY & DEDUCTIONS ─────────────────────────────────
  getSalaryRecord(staffId, monthKey) {
    const staff = this.getStaffById(staffId);
    if (!staff) return null;

    const stats = this.calculateAttendanceStats(staffId, monthKey);
    const baseSalary = staff.baseSalary ?? 20000;
    const totalDays = stats.totalDaysInMonth;

    const perDayRate = totalDays > 0 ? baseSalary / totalDays : 0;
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

  getAllSalaryPayments() {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem(tenantKey(STORAGE_KEY_PAYMENTS));
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  async fetchLiveSalaryPayments() {
    const response = await httpClient.get('/business/salon/salaries');
    const payments = {};
    for (const item of response.data ?? response) {
      const key = `${item.staffId}_${item.monthKey}`;
      payments[key] ??= {
        status: 'PAID',
        paidAt: item.paymentDate,
        paymentMethod: item.paymentMethod,
        notes: item.notes,
      };
    }
    localStorage.setItem(tenantKey(STORAGE_KEY_PAYMENTS), JSON.stringify(payments));
  },

  async recordPayment(staffId, monthKey, paymentDetails = {}) {
    const salary = this.getSalaryRecord(staffId, monthKey);
    if (!salary) throw new Error('Salon staff member not found.');
    const response = await httpClient.post('/business/salon/salaries', {
      staffId,
      monthKey,
      paidAmount: paymentDetails.amount ?? salary.netSalary,
      paymentMethod: paymentDetails.paymentMethod || 'BANK_TRANSFER',
      notes: paymentDetails.notes || 'Salary disbursed',
    });
    const payment = response.data ?? response;
    const payments = this.getAllSalaryPayments();
    payments[`${staffId}_${monthKey}`] = {
      status: 'PAID',
      paidAt: payment.paymentDate,
      paymentMethod: payment.paymentMethod,
      notes: payment.notes,
    };
    localStorage.setItem(tenantKey(STORAGE_KEY_PAYMENTS), JSON.stringify(payments));
  },

  async markSalaryPending(staffId, monthKey) {
    await httpClient.patch(`/business/salon/salaries/${staffId}/${monthKey}/reverse`);
    const payments = this.getAllSalaryPayments();
    delete payments[`${staffId}_${monthKey}`];
    localStorage.setItem(tenantKey(STORAGE_KEY_PAYMENTS), JSON.stringify(payments));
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
