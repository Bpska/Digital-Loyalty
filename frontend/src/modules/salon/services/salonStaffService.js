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

export async function callSalonApi(endpoint, options = {}) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const urls = [
    `/api/v1${cleanEndpoint}`,
    `http://127.0.0.1:4000/api/v1${cleanEndpoint}`,
    `http://localhost:4000/api/v1${cleanEndpoint}`,
  ];

  for (const url of urls) {
    try {
      const res = await fetch(url, options);
      if (res && (res.ok || res.status === 200 || res.status === 201)) {
        return res;
      }
    } catch (_) {}
  }
  return null;
}

export const salonStaffService = {
  // ── STAFF CRUD ──────────────────────────────────────────
  getAllStaff() {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY_STAFF);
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
            const oldRaw = localStorage.getItem(STORAGE_KEY_STAFF);
            const newRaw = JSON.stringify(live);
            if (oldRaw !== newRaw) {
              localStorage.setItem(STORAGE_KEY_STAFF, newRaw);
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
      businessId: 'b0000000-0000-4000-8000-000000000099',
      name: (data.name || '').trim(),
      gender: data.gender || 'Female',
      age: parseInt(data.age, 10) || 25,
      phone: (data.phone || '').trim(),
      role: (data.role || 'Stylist').trim(),
      baseSalary: parseFloat(data.baseSalary) || 20000,
      joiningDate: data.joiningDate || new Date().toISOString().slice(0, 10),
      status: data.status || 'ACTIVE',
      specialties: Array.isArray(data.specialties) ? data.specialties : [],
    };

    let serverStaff = null;
    try {
      const res = await callSalonApi('/business/salon/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanPayload),
      });
      if (res) {
        serverStaff = await res.json();
      }
    } catch (e) {
      console.warn('Backend staff creation fallback:', e);
    }

    const newStaff = serverStaff && serverStaff.id
      ? serverStaff
      : {
          ...cleanPayload,
          id: `staff-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

    const updated = [newStaff, ...list.filter((s) => s.id !== newStaff.id)];
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_STAFF, JSON.stringify(updated));
      window.dispatchEvent(new Event('salon_staff_changed'));
    }

    return newStaff;
  },

  updateStaff(id, updates) {
    const list = this.getAllStaff();
    const updated = list.map((s) => {
      if (String(s.id) === String(id)) {
        return {
          ...s,
          ...updates,
          age: updates.age !== undefined ? parseInt(updates.age, 10) || s.age : s.age,
          baseSalary: updates.baseSalary !== undefined ? parseFloat(updates.baseSalary) || s.baseSalary : s.baseSalary
        };
      }
      return s;
    });
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_STAFF, JSON.stringify(updated));
      window.dispatchEvent(new Event('salon_staff_changed'));
    }

    // Persist updates to database asynchronously
    try {
      fetch(`http://localhost:4000/api/v1/business/salon/staff/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      }).catch(() => {});
    } catch (_) {}

    return updated.find((s) => String(s.id) === String(id));
  },

  deleteStaff(id) {
    const list = this.getAllStaff();
    const filtered = list.filter((s) => String(s.id) !== String(id));
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_STAFF, JSON.stringify(filtered));
      window.dispatchEvent(new Event('salon_staff_changed'));
    }

    // Persist deletion to database asynchronously
    try {
      fetch(`http://localhost:4000/api/v1/business/salon/staff/${id}`, {
        method: 'DELETE',
      }).catch(() => {});
    } catch (_) {}

    return true;
  },

  updateBaseSalary(id, newBaseSalary) {
    return this.updateStaff(id, { baseSalary: parseFloat(newBaseSalary) || 0 });
  },

  // ── ATTENDANCE ──────────────────────────────────────────
  getAllAttendance() {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY_ATTENDANCE);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  async fetchLiveAttendance(monthKey) {
    const key = monthKey || formatMonthKey();
    try {
      const res = await fetch(`http://localhost:4000/api/v1/business/salon/attendance?monthKey=${key}`);
      if (res.ok) {
        const live = await res.json();
        const all = this.getAllAttendance();
        Object.entries(live).forEach(([staffId, days]) => {
          all[`${staffId}_${key}`] = days;
        });
        if (typeof window !== 'undefined') {
          localStorage.setItem(STORAGE_KEY_ATTENDANCE, JSON.stringify(all));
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

  setDayAttendance(staffId, monthKey, dayNumber, status) {
    const all = this.getAllAttendance();
    const staffKey = `${staffId}_${monthKey}`;
    const current = all[staffKey] || {};
    current[dayNumber] = status; // 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'OFF' | 'UNMARKED'
    all[staffKey] = current;

    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_ATTENDANCE, JSON.stringify(all));
    }

    // Persist to database asynchronously
    try {
      fetch('http://localhost:4000/api/v1/business/salon/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          staffId,
          monthKey,
          daysData: current,
        }),
      }).catch(() => {});
    } catch (_) {}

    return current;
  },

  bulkMarkMonth(staffId, monthKey, status = 'PRESENT') {
    const all = this.getAllAttendance();
    const staffKey = `${staffId}_${monthKey}`;
    const [yearStr, monthStr] = monthKey.split('-');
    const daysCount = getDaysInMonth(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1);

    const days = {};
    for (let day = 1; day <= daysCount; day++) {
      days[day] = status;
    }
    all[staffKey] = days;

    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_ATTENDANCE, JSON.stringify(all));
    }

    try {
      fetch('http://localhost:4000/api/v1/business/salon/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          staffId,
          monthKey,
          daysData: days,
        }),
      }).catch(() => {});
    } catch (_) {}

    return days;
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
    const baseSalary = staff.baseSalary || 20000;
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
      const raw = localStorage.getItem(STORAGE_KEY_PAYMENTS);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  recordPayment(staffId, monthKey, paymentDetails = {}) {
    const payments = this.getAllSalaryPayments();
    const paymentKey = `${staffId}_${monthKey}`;
    const record = {
      status: 'PAID',
      paidAt: paymentDetails.paidAt || new Date().toISOString(),
      paymentMethod: paymentDetails.paymentMethod || 'BANK_TRANSFER',
      notes: paymentDetails.notes || 'Salary disbursed'
    };
    payments[paymentKey] = record;
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_PAYMENTS, JSON.stringify(payments));
    }

    try {
      fetch('http://localhost:4000/api/v1/business/salon/salaries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          staffId,
          monthKey,
          paidAmount: paymentDetails.amount || 0,
          paymentMethod: record.paymentMethod,
          notes: record.notes,
        }),
      }).catch(() => {});
    } catch (_) {}

    return record;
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
