// ── Salon Staff & Attendance & Salary Management Service ──────────
const STORAGE_KEY_STAFF = 'salon_staff_members';
const STORAGE_KEY_ATTENDANCE = 'salon_staff_attendance';
const STORAGE_KEY_PAYMENTS = 'salon_staff_salary_payments';

// Default initial staff profiles
const INITIAL_STAFF = [
  {
    id: 'staff-1',
    name: 'Pooja Sharma',
    gender: 'Female',
    age: 26,
    phone: '9876543210',
    role: 'Senior Hair Stylist',
    baseSalary: 28000,
    joiningDate: '2026-01-10',
    status: 'ACTIVE',
    createdAt: '2026-01-10T09:00:00.000Z'
  },
  {
    id: 'staff-2',
    name: 'Rohit Verma',
    gender: 'Male',
    age: 28,
    phone: '9876543211',
    role: 'Master Barber & Beard Artist',
    baseSalary: 25000,
    joiningDate: '2026-02-15',
    status: 'ACTIVE',
    createdAt: '2026-02-15T09:00:00.000Z'
  },
  {
    id: 'staff-3',
    name: 'Ananya Sen',
    gender: 'Female',
    age: 24,
    phone: '9876543212',
    role: 'Nail & Makeup Artist',
    baseSalary: 22000,
    joiningDate: '2026-03-01',
    status: 'ACTIVE',
    createdAt: '2026-03-01T09:00:00.000Z'
  }
];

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

// Generate realistic initial attendance for staff for November 2026 (or given month)
function generateInitialMonthAttendance(staffId, monthKey) {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monthStr, 10) - 1;
  const daysCount = getDaysInMonth(year, monthIndex);

  const days = {};
  for (let day = 1; day <= daysCount; day++) {
    const d = new Date(year, monthIndex, day);
    const dayOfWeek = d.getDay(); // 0: Sunday, 1: Monday, ...

    // Salon weekly off is Tuesday (day 2) or Monday (day 1)
    if (dayOfWeek === 2) {
      days[day] = 'OFF';
    } else if (day === 5 || day === 18) {
      // Sample leaves
      days[day] = 'ABSENT';
    } else {
      days[day] = 'PRESENT';
    }
  }
  return days;
}

export const salonStaffService = {
  // ── STAFF CRUD ──────────────────────────────────────────
  getAllStaff() {
    if (typeof window === 'undefined') return INITIAL_STAFF;
    try {
      const raw = localStorage.getItem(STORAGE_KEY_STAFF);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY_STAFF, JSON.stringify(INITIAL_STAFF));
        return INITIAL_STAFF;
      }
      return JSON.parse(raw);
    } catch {
      return INITIAL_STAFF;
    }
  },

  getStaffById(id) {
    const list = this.getAllStaff();
    return list.find((s) => String(s.id) === String(id)) || null;
  },

  addStaff(data) {
    const list = this.getAllStaff();
    const newStaff = {
      id: `staff-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: (data.name || '').trim(),
      gender: data.gender || 'Female',
      age: parseInt(data.age, 10) || 25,
      phone: (data.phone || '').trim(),
      role: (data.role || 'Stylist').trim(),
      baseSalary: parseFloat(data.baseSalary) || 20000,
      joiningDate: data.joiningDate || new Date().toISOString().slice(0, 10),
      status: data.status || 'ACTIVE',
      createdAt: new Date().toISOString()
    };

    const updated = [newStaff, ...list];
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_STAFF, JSON.stringify(updated));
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
    }
    return updated.find((s) => String(s.id) === String(id));
  },

  deleteStaff(id) {
    const list = this.getAllStaff();
    const filtered = list.filter((s) => String(s.id) !== String(id));
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_STAFF, JSON.stringify(filtered));
    }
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

  getStaffAttendance(staffId, monthKey) {
    const all = this.getAllAttendance();
    const staffKey = `${staffId}_${monthKey}`;
    if (!all[staffKey]) {
      // Generate default initial attendance for this staff & month
      const initial = generateInitialMonthAttendance(staffId, monthKey);
      all[staffKey] = initial;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_ATTENDANCE, JSON.stringify(all));
      }
      return initial;
    }
    return all[staffKey];
  },

  setDayAttendance(staffId, monthKey, dayNumber, status) {
    const all = this.getAllAttendance();
    const staffKey = `${staffId}_${monthKey}`;
    const current = all[staffKey] || generateInitialMonthAttendance(staffId, monthKey);
    current[dayNumber] = status; // 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'OFF' | 'UNMARKED'
    all[staffKey] = current;

    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_ATTENDANCE, JSON.stringify(all));
    }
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
    return days;
  },

  // Compute attendance stats for a staff member in a month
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

    // Effective days worked: Present + 0.5 * HalfDay
    const effectivePresentDays = presentDays + halfDays * 0.5;

    // Working days expected excluding salon weekly offs
    const totalWorkingDays = Math.max(1, totalDaysInMonth - offDays);
    const attendancePercentage = Math.min(100, Math.round((effectivePresentDays / totalWorkingDays) * 100));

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

    // Per day salary rate based on month days
    const perDayRate = totalDays > 0 ? baseSalary / totalDays : 0;

    // Absent deduction: absent days + 0.5 * halfDays
    const leaveDaysDeducted = stats.absentDays + stats.halfDays * 0.5;
    const deductionAmount = Math.round(leaveDaysDeducted * perDayRate);

    // Final Net Salary payable
    const netSalary = Math.max(0, Math.round(baseSalary - deductionAmount));

    // Check payment status from storage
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
    payments[paymentKey] = {
      status: 'PAID',
      paidAt: paymentDetails.paidAt || new Date().toISOString(),
      paymentMethod: paymentDetails.paymentMethod || 'CASH',
      notes: paymentDetails.notes || 'Full salary disbursed.'
    };
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_PAYMENTS, JSON.stringify(payments));
    }
    return payments[paymentKey];
  },

  markSalaryPending(staffId, monthKey) {
    const payments = this.getAllSalaryPayments();
    const paymentKey = `${staffId}_${monthKey}`;
    delete payments[paymentKey];
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_PAYMENTS, JSON.stringify(payments));
    }
    return true;
  }
};
