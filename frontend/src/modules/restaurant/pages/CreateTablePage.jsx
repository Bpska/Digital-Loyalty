import { countSuffix } from '@/shared/utils/countDisplay';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Trash2,
  Users,
  Layers,
  ArrowRight,
  AlertCircle,
  X,
  RefreshCw,
  Check,
  CheckCircle2,
  Home,
  ChevronRight,
  Tag,
  Search,
  CalendarCheck,
  QrCode,
  Printer,
  ChevronDown,
} from 'lucide-react';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '../api/restaurantApi';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText, getFoodPanelBrand } from '@/shared/utils/businessPanel';
import httpClient from '@/core/api/httpClient';

// Custom Dining Table SVG matching the exact silhouette in the Café design
function DiningTableGlyph({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M3 9.5C3 8.67 3.67 8 4.5 8H19.5C20.33 8 21 8.67 21 9.5V11H3V9.5Z"
        fill="currentColor"
      />
      <path
        d="M6.5 11H8.5L7.5 19H5.5L6.5 11ZM15.5 11H17.5L18.5 19H16.5L15.5 11Z"
        fill="currentColor"
      />
      <path
        d="M4 14.5H20"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

const STANDARD_AREAS = [
  'Ground Floor',
  'First Floor',
  'Balcony',
  'Terrace',
  'Outdoor Patio',
  'VIP Lounge',
];

export default function CreateTablePage() {
  const businessId = useAuthStore((s) => s.user?.businessId || s.user?.business?.id);
  const branchId = useMockSessionStore((s) => s.getActiveBranch()?.id);
  return <ScopedCreateTablePage key={`${businessId || 'default'}:${branchId || 'primary'}`} />;
}

function ScopedCreateTablePage() {
  const { user } = useAuthStore();
  const branch = useMockSessionStore((s) => s.getActiveBranch());

  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liveOutletLabel, setLiveOutletLabel] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [rowDraft, setRowDraft] = useState({ name: '', code: '', capacity: '4', area: 'Ground Floor' });

  // Filters for Configured Dining Tables directory
  const [searchQuery, setSearchQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState('ALL');

  // Custom area input mode when "+ Custom Floor / Area..." is picked
  const [customAreaMode, setCustomAreaMode] = useState(false);

  // QR Stand Modal state
  const [qrModalTable, setQrModalTable] = useState(null);
  const [qrData, setQrData] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);

  const emptyForm = { name: '', code: '', capacity: '', area: '' };
  const [form, setForm] = useState(emptyForm);

  // Load live branch/tenant badge + tables from PostgreSQL
  const loadTables = useCallback(async () => {
    try {
      const params = branch?.id ? { branchId: branch.id } : {};
      const response = await restaurantApi.getTables(params);
      const list = Array.isArray(response) ? response : response?.data || [];
      setTables(list);
      setError('');
    } catch (e) {
      setError(e?.message || 'Could not load dining tables from database.');
    } finally {
      setLoading(false);
    }
  }, [branch?.id]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadTables();

    // Resolve live branch / café label from PostgreSQL
    (async () => {
      try {
        const [branchesRes, tenantRes] = await Promise.allSettled([
          httpClient.get('/branches'),
          httpClient.get('/tenancy/current'),
        ]);
        if (!alive) return;
        const branchList =
          branchesRes.status === 'fulfilled'
            ? Array.isArray(branchesRes.value)
              ? branchesRes.value
              : branchesRes.value?.data || []
            : [];
        const primary =
          (branch?.id && branchList.find((b) => b.id === branch.id)) ||
          branchList.find((b) => b.isPrimary) ||
          branchList[0];
        const tenant =
          tenantRes.status === 'fulfilled'
            ? tenantRes.value?.data || tenantRes.value
            : null;

        const branchName = primary?.name?.trim();
        const isGeneric =
          !branchName ||
          ['main branch', 'primary branch', 'default branch'].includes(branchName.toLowerCase());
        setLiveOutletLabel(
          (!isGeneric ? branchName : null) ||
            tenant?.name ||
            user?.business?.name ||
            branchName ||
            'Active Outlet',
        );
      } catch {
        // Ignore and use fallback
      }
    })();

    return () => {
      alive = false;
    };
  }, [branch?.id, loadTables, user?.business?.name]);

  // Distinct dining areas combining live DB areas + standard options for form selector
  const dbAreas = useMemo(() => {
    const set = new Set();
    tables.forEach((t) => {
      const a = (t.area || '').trim();
      if (a) set.add(a);
    });
    return Array.from(set);
  }, [tables]);

  const selectableAreas = useMemo(() => {
    const merged = new Set([...dbAreas, ...STANDARD_AREAS]);
    return Array.from(merged);
  }, [dbAreas]);

  // Live 5 KPI Metrics computed from real database tables
  const stats = useMemo(() => {
    const total = tables.length;
    let available = 0;
    let occupied = 0;
    let reserved = 0;
    const distinctAreas = new Set();

    tables.forEach((t) => {
      const st = String(t.status || 'AVAILABLE').toUpperCase();
      if (st === 'OCCUPIED') occupied += 1;
      else if (st === 'RESERVED') reserved += 1;
      else available += 1;

      const areaName = (t.area || 'Ground Floor').trim();
      if (areaName) distinctAreas.add(areaName.toLowerCase());
    });

    return {
      total,
      available,
      occupied,
      reserved,
      areasCount: distinctAreas.size,
    };
  }, [tables]);

  // Filtered tables for the directory table
  const filteredTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tables.filter((t) => {
      const tArea = (t.area || 'Ground Floor').trim();
      if (areaFilter !== 'ALL' && tArea.toLowerCase() !== areaFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        (t.name || '').toLowerCase().includes(q) ||
        (t.code || '').toLowerCase().includes(q) ||
        tArea.toLowerCase().includes(q) ||
        String(t.capacity || '').includes(q)
      );
    });
  }, [tables, searchQuery, areaFilter]);

  const runAction = async (fn) => {
    if (busy) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await fn();
      await loadTables();
    } catch (e) {
      setError(e?.response?.data?.error?.message || e?.message || 'Changes could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTable = (e) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    if (cleanName.length < 1 || cleanName.length > 60) {
      setError('Please enter a valid Table Name (1 to 60 characters).');
      return;
    }
    const seats = Number(form.capacity);
    if (!Number.isInteger(seats) || seats < 1 || seats > 50) {
      setError('Please enter a valid Guest Capacity (whole number between 1 and 50 seats).');
      return;
    }
    if (form.code.trim().length > 24) {
      setError('Table Code must be at most 24 characters.');
      return;
    }

    runAction(async () => {
      const payload = {
        name: form.name.trim(),
        ...(form.code.trim() ? { code: form.code.trim() } : {}),
        capacity: seats,
        area: form.area.trim() || 'Ground Floor',
      };

      await restaurantApi.createTable({
        ...payload,
        ...(branch?.id ? { branchId: branch.id } : {}),
      });
      setSuccess(`New dining table "${payload.name}" created successfully.`);
      setCustomAreaMode(false);
      setForm(emptyForm);
    });
  };

  const handleStartEdit = (table) => {
    setEditing(table.id);
    setRowDraft({
      name: table.name || '',
      code: table.code || '',
      capacity: String(table.capacity || 4),
      area: (table.area || 'Ground Floor').trim(),
    });
  };

  const handleSaveRowEdit = (tableId) => {
    const cleanName = rowDraft.name.trim();
    if (cleanName.length < 1 || cleanName.length > 60) {
      setError('Please enter a valid Table Name (1 to 60 characters).');
      return;
    }
    const seats = Number(rowDraft.capacity);
    if (!Number.isInteger(seats) || seats < 1 || seats > 50) {
      setError('Capacity must be a whole number between 1 and 50 seats.');
      return;
    }
    runAction(async () => {
      await restaurantApi.updateTable(tableId, {
        name: rowDraft.name.trim(),
        ...(rowDraft.code.trim() ? { code: rowDraft.code.trim() } : {}),
        capacity: seats,
        area: rowDraft.area.trim() || 'Ground Floor',
      });
      setEditing(null);
      setSuccess(`Table "${rowDraft.name.trim()}" updated successfully.`);
    });
  };

  const handleDeleteTable = (table) => {
    if (table.activeSession || table.status === 'OCCUPIED') {
      setError(`Cannot delete "${table.name}" while an order session is active.`);
      return;
    }
    if (!window.confirm(`Delete dining table "${table.name}"?`)) return;
    runAction(async () => {
      await restaurantApi.deleteTable(table.id);
      if (editing === table.id) {
        setEditing(null);
        setForm(emptyForm);
      }
      setSuccess(`Table "${table.name}" removed.`);
    });
  };

  const handleToggleReserved = (table) => {
    if (table.status === 'OCCUPIED') return;
    const nextStatus = table.status === 'RESERVED' ? 'AVAILABLE' : 'RESERVED';
    runAction(async () => {
      await restaurantApi.updateTableStatus(table.id, nextStatus);
      setSuccess(
        `Table "${table.name}" marked as ${nextStatus === 'RESERVED' ? 'Reserved' : 'Available'}.`,
      );
    });
  };

  const handleOpenQrModal = async (table) => {
    setQrModalTable(table);
    setQrData(null);
    setQrLoading(true);
    try {
      const res = await restaurantApi.getTableQr(table.id);
      setQrData(res?.data ?? res);
    } catch {
      setQrData(null);
    } finally {
      setQrLoading(false);
    }
  };

  const businessCategory = useMockSessionStore((s) => s.businessCategory) || user?.businessCategory || user?.business?.category || '';
  const foodBrand = getFoodPanelBrand(businessCategory);
  const outletDisplay =
    liveOutletLabel || branch?.name || user?.business?.name || `${foodBrand.shortName} Floor`;

  return (
    <div className="w-full pb-16 text-[#2B1409] font-sans select-none space-y-5">
      {/* ── TOP BREADCRUMB ── */}
      <PageBreadcrumbTrail className="flex items-center gap-1.5 text-xs font-medium text-[#7D6252] pt-0.5">
        <Link
          to="/restaurant/dashboard"
          className="inline-flex items-center gap-1.5 font-bold text-[#4A200D] hover:text-[#B84A14] transition-colors"
        >
          <Home className="w-3.5 h-3.5 text-[#5A2912]" />
          <span>{brandFoodPanelText('Café Operations', businessCategory)}</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#B49B8A]" />
        <span>Table Management</span>
        <ChevronRight className="w-3.5 h-3.5 text-[#B49B8A]" />
        <span className="font-extrabold text-[#2B1409]">Create Table</span>
      </PageBreadcrumbTrail>

      {/* ── HERO TITLE & RIGHT CONTROLS ── */}
      <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-3 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm border-b border-[#EFE2D3]/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white shadow-[0_6px_16px_rgba(234,88,12,0.28)] flex items-center justify-center shrink-0">
            <DiningTableGlyph className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#4A1D0A] leading-tight">
              Create & Configure Dining Tables
            </h1>
            <p className="text-xs sm:text-[13px] text-[#6F5444] font-medium mt-0.5">
              Define table numbers, dining zones (e.g. Ground Floor, Balcony, Terrace), and guest seating capacities.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Live Outlet / Branch Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E7F6EC] border border-[#C3E7CF] text-[#146C3B] text-xs font-bold shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse shrink-0" />
            <span className="truncate max-w-[210px]">{outletDisplay}</span>
          </div>

          <div className="hidden sm:block h-6 w-px bg-[#DFCFC0]" />

          {/* View Table & Orders Floor Button */}
          <Link
            to="/restaurant/tables"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFFDFB] hover:bg-[#FFF4E8] border border-[#C8A488] text-[#4A200D] text-xs font-extrabold shadow-2xs transition-all hover:shadow-sm"
          >
            <Layers className="w-3.5 h-3.5 text-[#8B3E12]" />
            <span>View Table & Orders Floor</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#8B3E12]" />
          </Link>
        </div>
      </div>

      {/* ── ALERTS / TOAST BANNERS ── */}
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] text-[#9F1239] text-xs font-bold flex items-center justify-between shadow-2xs"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#E11D48]" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            className="p-1 rounded-lg hover:bg-rose-100 text-[#9F1239]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-2xl bg-[#EAF8EE] border border-[#BFE8CB] text-[#14532D] text-xs font-bold flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#16A34A]" />
            <span>{success}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess('')}
            className="p-1 rounded-lg hover:bg-emerald-100 text-[#14532D]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── 5 PASTEL SUMMARY KPI CARDS (Live Database Counts) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* 1. Total Tables */}
        <div className="rounded-2xl bg-[#FDF2E7] border border-[#F3DEC9] px-4 py-3.5 flex items-center gap-3.5 shadow-[0_3px_12px_rgba(74,35,15,0.03)]">
          <div className="w-11 h-11 rounded-xl bg-[#FBE3CB] text-[#C85A17] flex items-center justify-center shrink-0">
            <DiningTableGlyph className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#5C3A24]">Total Tables</div>
            <div className="text-2xl sm:text-[26px] font-black text-[#4A1D0A] leading-tight">
              {stats.total}
            </div>
          </div>
        </div>

        {/* 2. Available */}
        <div className="rounded-2xl bg-[#EBF9F0] border border-[#CBEED8] px-4 py-3.5 flex items-center gap-3.5 shadow-[0_3px_12px_rgba(22,163,74,0.04)]">
          <div className="w-11 h-11 rounded-xl bg-[#D6F3E1] text-[#16A34A] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" strokeWidth={2.2} />
          </div>
          <div>
            <div className="text-xs font-bold text-[#1E462D]">Available</div>
            <div className="text-2xl sm:text-[26px] font-black text-[#122B1C] leading-tight">
              {stats.available}
            </div>
          </div>
        </div>

        {/* 3. Occupied */}
        <div className="rounded-2xl bg-[#FFF8E6] border border-[#F6E4B6] px-4 py-3.5 flex items-center gap-3.5 shadow-[0_3px_12px_rgba(217,119,6,0.04)]">
          <div className="w-11 h-11 rounded-xl bg-[#FDEBC1] text-[#D97706] flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" strokeWidth={2.1} />
          </div>
          <div>
            <div className="text-xs font-bold text-[#5C3A16]">Occupied</div>
            <div className="text-2xl sm:text-[26px] font-black text-[#4A1D0A] leading-tight">
              {stats.occupied}
            </div>
          </div>
        </div>

        {/* 4. Reserved */}
        <div className="rounded-2xl bg-[#FFF0F1] border border-[#FAD4D8] px-4 py-3.5 flex items-center gap-3.5 shadow-[0_3px_12px_rgba(225,29,72,0.04)]">
          <div className="w-11 h-11 rounded-xl bg-[#FDE0E3] text-[#DC2626] flex items-center justify-center shrink-0">
            <CalendarCheck className="w-6 h-6" strokeWidth={2.1} />
          </div>
          <div>
            <div className="text-xs font-bold text-[#5C2429]">Reserved</div>
            <div className="text-2xl sm:text-[26px] font-black text-[#4A1D0A] leading-tight">
              {stats.reserved}
            </div>
          </div>
        </div>

        {/* 5. Dining Areas */}
        <div className="col-span-2 sm:col-span-1 rounded-2xl bg-[#F4F0FF] border border-[#E2D8FC] px-4 py-3.5 flex items-center gap-3.5 shadow-[0_3px_12px_rgba(124,58,237,0.04)]">
          <div className="w-11 h-11 rounded-xl bg-[#E8DFFF] text-[#7C3AED] flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" strokeWidth={2.1} />
          </div>
          <div>
            <div className="text-xs font-bold text-[#3F2A6B]">Dining Areas</div>
            <div className="text-2xl sm:text-[26px] font-black text-[#2B1409] leading-tight">
              {stats.areasCount}
            </div>
          </div>
        </div>
      </div>

      {/* ── ADD / EDIT DINING TABLE FORM CARD ── */}
      <div className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-5 sm:p-6 shadow-[0_4px_20px_rgba(74,35,15,0.04)] space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#924317] text-white flex items-center justify-center shadow-xs shrink-0">
              <Plus className="w-5 h-5 stroke-[2.6]" />
            </div>
            <div>
              <h2 className="text-[17px] font-extrabold text-[#4A1D0A] leading-snug">
                Add New Dining Table
              </h2>
              <p className="text-xs text-[#7D6252] font-medium">
                Enter table details below to add it to your dining floor roster.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveTable}>
          <div className="flex flex-col lg:flex-row lg:items-end gap-3.5">
            {/* 1. Table Name */}
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-bold text-[#3B1A0B] mb-1.5">
                Table Name <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C6850] pointer-events-none">
                  <DiningTableGlyph className="w-4 h-4" />
                </span>
                <input
                  aria-label="Table name"
                  required
                  value={form.name}
                  placeholder="e.g. Table 1, Table 2"
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full h-[42px] pl-10 pr-3.5 rounded-xl bg-[#FFFDFB] border border-[#E4D3C3] text-xs sm:text-[13px] font-medium text-[#2B1409] placeholder-[#A18775] focus:outline-none focus:border-[#B85219] focus:ring-2 focus:ring-[#B85219]/15 transition-all"
                />
              </div>
            </div>

            {/* 2. Table Code (Short Display) */}
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-bold text-[#3B1A0B] mb-1.5">
                Table Code (Short Display)
              </label>
              <div className="relative">
                <Tag className="w-4 h-4 text-[#8C6850] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  aria-label="Table code"
                  value={form.code}
                  placeholder="e.g. 01, 02, T-1"
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full h-[42px] pl-10 pr-3.5 rounded-xl bg-[#FFFDFB] border border-[#E4D3C3] text-xs sm:text-[13px] font-medium text-[#2B1409] placeholder-[#A18775] focus:outline-none focus:border-[#B85219] focus:ring-2 focus:ring-[#B85219]/15 transition-all"
                />
              </div>
            </div>

            {/* 3. Guest Capacity (Seats) */}
            <div className="w-full lg:w-[210px] shrink-0">
              <label className="block text-xs font-bold text-[#3B1A0B] mb-1.5">
                Guest Capacity (Seats) <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-[#8C6850] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  aria-label="Seats"
                  required
                  type="number"
                  min="1"
                  max="100"
                  value={form.capacity}
                  placeholder="e.g. 4"
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  className="w-full h-[42px] pl-10 pr-3.5 rounded-xl bg-[#FFFDFB] border border-[#E4D3C3] text-xs sm:text-[13px] font-medium text-[#2B1409] placeholder-[#A18775] focus:outline-none focus:border-[#B85219] focus:ring-2 focus:ring-[#B85219]/15 transition-all"
                />
              </div>
            </div>

            {/* 4. Floor / Dining Area */}
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-bold text-[#3B1A0B] mb-1.5">
                Floor / Dining Area
              </label>
              {customAreaMode ? (
                <div className="relative">
                  <Layers className="w-4 h-4 text-[#8C6850] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    aria-label="Custom floor or area"
                    value={form.area}
                    placeholder="Type floor / area name..."
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    className="w-full h-[42px] pl-10 pr-8 rounded-xl bg-[#FFFDFB] border border-[#E4D3C3] text-xs sm:text-[13px] font-medium text-[#2B1409] placeholder-[#A18775] focus:outline-none focus:border-[#B85219] focus:ring-2 focus:ring-[#B85219]/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCustomAreaMode(false);
                      setForm((f) => ({ ...f, area: '' }));
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C6850] hover:text-[#2B1409]"
                    title="Choose from preset areas"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <Layers className="w-4 h-4 text-[#8C6850] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    aria-label="Floor or dining area"
                    value={form.area}
                    onChange={(e) => {
                      if (e.target.value === '__CUSTOM__') {
                        setCustomAreaMode(true);
                        setForm({ ...form, area: '' });
                      } else {
                        setForm({ ...form, area: e.target.value });
                      }
                    }}
                    className={`w-full h-[42px] pl-10 pr-9 rounded-xl bg-[#FFFDFB] border border-[#E4D3C3] text-xs sm:text-[13px] font-medium appearance-none cursor-pointer focus:outline-none focus:border-[#B85219] focus:ring-2 focus:ring-[#B85219]/15 transition-all ${
                      form.area ? 'text-[#2B1409]' : 'text-[#7D6252]'
                    }`}
                  >
                    <option value="">Select Floor / Area</option>
                    {selectableAreas.map((areaName) => (
                      <option key={areaName} value={areaName}>
                        {areaName}
                      </option>
                    ))}
                    <option value="__CUSTOM__">+ Custom Floor / Area...</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#6E4E3A] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              )}
            </div>

            <div className="hidden lg:block h-10 w-px bg-[#EAD9C8] shrink-0 mx-0.5" />

            {/* 5. Submit Button */}
            <button
              disabled={busy}
              type="submit"
              className="h-[42px] px-6 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] hover:from-[#7A350E] hover:to-[#5B2407] text-white text-xs sm:text-[13px] font-extrabold shadow-[0_4px_14px_rgba(110,46,11,0.28)] flex items-center justify-center gap-2 shrink-0 transition-all active:scale-[0.98] disabled:opacity-55 cursor-pointer"
            >
              {busy ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>{editing ? 'Save Changes' : 'Create Table'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* ── CONFIGURED DINING TABLES DIRECTORY CARD ── */}
      <div className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-5 sm:p-6 shadow-[0_4px_20px_rgba(74,35,15,0.04)] space-y-4">
        {/* Card Header + Search & Area Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#924317] text-white flex items-center justify-center shadow-xs shrink-0">
              <DiningTableGlyph className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[17px] font-extrabold text-[#4A1D0A] leading-snug">
                Configured Dining Tables {countSuffix(tables.length)}
              </h2>
              <p className="text-xs text-[#7D6252] font-medium">
                List of all dining tables currently registered in your system.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Table Input */}
            <div className="relative flex-1 sm:flex-initial sm:w-[270px]">
              <Search className="w-4 h-4 text-[#8C6D5B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search table (e.g. Table 1, T-1)..."
                className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#FFFDFB] border border-[#E4D3C3] text-xs font-medium text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:border-[#B85219] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C6D5B] hover:text-[#2B1409]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Area Filter Select */}
            <div className="relative">
              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                className="h-10 pl-3.5 pr-9 rounded-xl bg-[#FFFDFB] border border-[#E4D3C3] text-xs font-extrabold text-[#2B1409] appearance-none cursor-pointer focus:outline-none focus:border-[#B85219]"
              >
                <option value="ALL">All Areas</option>
                {dbAreas.map((areaName) => (
                  <option key={areaName} value={areaName}>
                    {areaName}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#5A2912] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Directory Table */}
        {loading ? (
          <div className="py-14 flex flex-col items-center justify-center gap-2 text-[#8C6D5B]">
            <RefreshCw className="w-6 h-6 animate-spin text-[#B85219]" />
            <span className="text-xs font-semibold">Loading dining tables from database...</span>
          </div>
        ) : filteredTables.length === 0 ? (
          <div className="py-12 text-center rounded-2xl border border-dashed border-[#E4D3C3] bg-[#FAF4EC]/50 space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#F6E6D6] text-[#924317] mx-auto flex items-center justify-center">
              <DiningTableGlyph className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-extrabold text-[#3B1A0B]">
              {tables.length === 0 ? 'No dining tables registered yet' : 'No matching tables found'}
            </h4>
            <p className="text-xs text-[#7D6252] max-w-sm mx-auto">
              {tables.length === 0
                ? brandFoodPanelText('Use the "Add New Dining Table" form above to register your first café table.', businessCategory)
                : 'Try clearing your search or switching the Dining Area filter back to All Areas.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F9EDE0] text-[#5C2B10] text-xs font-extrabold">
                  <th className="py-3 px-4 rounded-l-xl w-16">#</th>
                  <th className="py-3 px-4">Table Name</th>
                  <th className="py-3 px-4">Table Code</th>
                  <th className="py-3 px-4">Floor / Area</th>
                  <th className="py-3 px-4">Capacity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 rounded-r-xl text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3E6D8] text-xs sm:text-[13px]">
                {filteredTables.map((table, index) => {
                  const rowNum = String(index + 1).padStart(2, '0');
                  const statusUpper = String(table.status || 'AVAILABLE').toUpperCase();
                  const isOccupied = statusUpper === 'OCCUPIED';
                  const isReserved = statusUpper === 'RESERVED';
                  const isRowEditing = editing === table.id;
                  const displayCode =
                    table.code || table.name?.replace(/[^a-zA-Z0-9-]/g, '') || `T-${index + 1}`;

                  return (
                    <tr
                      key={table.id}
                      className={`transition-colors group ${
                        isRowEditing ? 'bg-[#FFF3E3]' : 'hover:bg-[#FDF7F0]'
                      }`}
                    >
                      {/* # Row Index */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center justify-center min-w-[30px] px-2 py-0.5 rounded-md bg-[#F7E8D8] text-[#6E391B] font-extrabold text-xs">
                          {rowNum}
                        </span>
                      </td>

                      {/* Table Name */}
                      <td className="py-3.5 px-4 font-extrabold text-[#2B1409]">
                        {isRowEditing ? (
                          <input
                            type="text"
                            autoFocus
                            value={rowDraft.name}
                            onChange={(e) => setRowDraft((d) => ({ ...d, name: e.target.value }))}
                            className="w-full min-w-[115px] h-8 px-2.5 rounded-lg bg-white border border-[#C87941] text-xs font-bold text-[#2B1409] focus:outline-none"
                          />
                        ) : (
                          table.name
                        )}
                      </td>

                      {/* Table Code */}
                      <td className="py-3.5 px-4">
                        {isRowEditing ? (
                          <input
                            type="text"
                            value={rowDraft.code}
                            onChange={(e) => setRowDraft((d) => ({ ...d, code: e.target.value }))}
                            className="w-20 h-8 px-2 rounded-lg bg-white border border-[#C87941] text-xs font-bold text-[#2B1409] focus:outline-none"
                          />
                        ) : (
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-lg bg-white border border-[#E2D2C3] text-xs font-bold text-[#3B1A0B] shadow-2xs">
                            {displayCode}
                          </span>
                        )}
                      </td>

                      {/* Floor / Area */}
                      <td className="py-3.5 px-4 font-semibold text-[#3B1A0B]">
                        {isRowEditing ? (
                          <select
                            value={rowDraft.area}
                            onChange={(e) => setRowDraft((d) => ({ ...d, area: e.target.value }))}
                            className="h-8 px-2 rounded-lg bg-white border border-[#C87941] text-xs font-bold text-[#2B1409] focus:outline-none"
                          >
                            {selectableAreas.map((areaName) => (
                              <option key={areaName} value={areaName}>
                                {areaName}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="inline-flex items-center gap-2">
                            <Layers className="w-4 h-4 text-[#8B3E12] shrink-0" />
                            <span>{table.area || 'Ground Floor'}</span>
                          </span>
                        )}
                      </td>

                      {/* Capacity */}
                      <td className="py-3.5 px-4 font-bold text-[#3B1A0B]">
                        {isRowEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              min="1"
                              max="100"
                              value={rowDraft.capacity}
                              onChange={(e) =>
                                setRowDraft((d) => ({ ...d, capacity: e.target.value }))
                              }
                              className="w-16 h-8 px-2 rounded-lg bg-white border border-[#C87941] text-xs font-bold text-[#2B1409] focus:outline-none"
                            />
                            <span className="text-xs text-[#6E391B]">Seats</span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-2">
                            <Users className="w-4 h-4 text-[#8B3E12] shrink-0" />
                            <span>
                              {table.capacity || 4} Seat{Number(table.capacity || 4) === 1 ? '' : 's'}
                            </span>
                          </span>
                        )}
                      </td>

                      {/* Status Pill */}
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          disabled={busy || isOccupied}
                          onClick={() => handleToggleReserved(table)}
                          title={
                            isOccupied
                              ? 'Active dine-in session in progress'
                              : 'Click to toggle Available / Reserved'
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold transition-opacity ${
                            isOccupied
                              ? 'bg-[#FFF3DA] text-[#C26A0A] cursor-default'
                              : isReserved
                              ? 'bg-[#EFE8FF] text-[#6D28D9] hover:opacity-85 cursor-pointer'
                              : 'bg-[#E5F7EC] text-[#15803D] hover:opacity-85 cursor-pointer'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isOccupied
                                ? 'bg-[#F59E0B]'
                                : isReserved
                                ? 'bg-[#7C3AED]'
                                : 'bg-[#16A34A]'
                            }`}
                          />
                          <span>
                            {isOccupied ? 'Occupied' : isReserved ? 'Reserved' : 'Available'}
                          </span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {isRowEditing ? (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleSaveRowEdit(table.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Save</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setEditing(null)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF1E6] hover:bg-[#EFE0CE] border border-[#E6D1BC] text-[#4A200D] text-xs font-bold cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Cancel</span>
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenQrModal(table)}
                                className="p-1.5 rounded-lg bg-[#FAF3EB] hover:bg-[#F2E3D2] border border-[#E6D1BC] text-[#6E391B] transition-colors cursor-pointer"
                                title={`View / Print QR Stand for ${table.name}`}
                              >
                                <QrCode className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleStartEdit(table)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF1E6] hover:bg-[#F3E2CE] border border-[#E6D1BC] text-[#4A200D] text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-[#8B3E12]" />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                disabled={busy || isOccupied}
                                onClick={() => handleDeleteTable(table)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFEBEB] hover:bg-[#FFD9D9] border border-[#FACACA] text-[#DC2626] text-xs font-bold transition-colors disabled:opacity-40 cursor-pointer"
                                title={
                                  isOccupied
                                    ? 'Close active table order before deleting'
                                    : `Delete ${table.name}`
                                }
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── TABLE QR STAND MODAL ── */}
      {qrModalTable && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E0C04]/60 backdrop-blur-xs animate-in fade-in"
          onClick={() => setQrModalTable(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#FFFDFB] border border-[#E8D5C3] p-6 shadow-2xl text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F2E5D7] pb-3">
              <div className="text-left">
                <h3 className="text-base font-extrabold text-[#3B1A0B]">
                  {qrModalTable.name} · Table QR
                </h3>
                <p className="text-[11px] text-[#7D6252]">
                  {qrModalTable.area || 'Ground Floor'} · {qrModalTable.capacity || 4} Seats
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrModalTable(null)}
                className="p-1.5 rounded-lg hover:bg-[#FAF1E6] text-[#7D6252]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {qrLoading ? (
              <div className="py-12 flex flex-col items-center gap-2 text-[#8C6D5B]">
                <RefreshCw className="w-6 h-6 animate-spin text-[#B85219]" />
                <span className="text-xs">Generating table QR code...</span>
              </div>
            ) : qrData?.qrDataUrl ? (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-white border border-[#EAD8C7] inline-block shadow-xs">
                  <img
                    src={qrData.qrDataUrl}
                    alt={`QR for ${qrModalTable.name}`}
                    className="w-48 h-48 object-contain mx-auto"
                  />
                </div>
                <p className="text-xs text-[#6F5444] font-medium">
                  {brandFoodPanelText('Customers scan this QR in the HeyLane mobile app to unlock your café menu & place table orders.', businessCategory)}
                </p>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Table QR Stand</span>
                </button>
              </div>
            ) : (
              <p className="py-8 text-xs text-[#8C6D5B]">
                Could not load QR preview right now. Please try again.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
