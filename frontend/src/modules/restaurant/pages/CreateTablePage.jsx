import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Trash2,
  Users,
  UtensilsCrossed,
  Layers,
  ArrowRight,
  AlertCircle,
  X,
  RefreshCw,
  Store,
  CheckCircle2,
  Table as TableIcon
} from 'lucide-react';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '../api/restaurantApi';
import { useAuthStore } from '@/shared/store/authStore';

export default function CreateTablePage() {
  const businessId = useAuthStore((s) => s.user?.businessId || s.user?.business?.id);
  const branchId = useMockSessionStore((s) => s.getActiveBranch()?.id);
  return <ScopedCreateTablePage key={`${businessId}:${branchId}`} />;
}

function ScopedCreateTablePage() {
  const navigate = useNavigate();
  const branch = useMockSessionStore((s) => s.getActiveBranch());
  const [tables, setTables] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);

  const empty = { name: '', code: '', capacity: 4, area: 'Ground Floor' };
  const [form, setForm] = useState(empty);

  const load = async () => {
    if (!branch?.id) return;
    try {
      const response = await restaurantApi.getTables({ branchId: branch.id });
      setTables(response.data ?? response);
    } catch (e) {
      setError(e.message || 'Could not load tables');
    }
  };

  useEffect(() => {
    let active = true;
    setTables([]);
    setEditing(null);
    setForm(empty);

    const refresh = async () => {
      try {
        if (!branch?.id) return;
        const response = await restaurantApi.getTables({ branchId: branch.id });
        if (active) {
          setTables(response.data ?? response);
          setError('');
        }
      } catch (e) {
        if (active) {
          setTables([]);
          setError(e.message || 'Could not load tables');
        }
      }
    };

    refresh();
    return () => {
      active = false;
    };
  }, [branch?.id]);

  const run = async (action) => {
    if (busy) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await action();
      await load();
    } catch (e) {
      setError(e.message || 'Changes could not be saved');
    } finally {
      setBusy(false);
    }
  };

  const save = (event) => {
    event.preventDefault();
    run(async () => {
      const data = {
        ...form,
        capacity: Number(form.capacity) || 1,
        ...(form.code ? {} : { code: undefined })
      };
      if (editing) {
        await restaurantApi.updateTable(editing, data);
        setSuccess(`Table "${form.name}" updated successfully.`);
      } else {
        await restaurantApi.createTable({ ...data, branchId: branch.id });
        setSuccess(`New table "${form.name}" created successfully.`);
      }
      setEditing(null);
      setForm(empty);
    });
  };

  const handleStartEdit = (table) => {
    setEditing(table.id);
    setForm({
      name: table.name,
      code: table.code || '',
      capacity: table.capacity || 4,
      area: table.area || 'Ground Floor'
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="w-full min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 pb-28 font-sans select-none antialiased overflow-y-auto">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
            <span className="text-emerald-800 font-bold">☕ Café Operations</span>
            <span>/</span>
            <span>4. Table Management</span>
            <span>/</span>
            <span className="text-slate-700 font-bold">Create Table</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Create & Configure Dining Tables
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold uppercase shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              {branch?.name || 'Main Branch'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Define table numbers, dining zones (e.g. Ground Floor, Balcony, Terrace), and guest seating capacities.
          </p>
        </div>

        {/* View Tables & Orders Link */}
        <div className="flex items-center gap-2">
          <Link
            to="/restaurant/tables"
            className="flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white text-xs font-extrabold rounded-xl shadow-xs transition-all"
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>View Table & Orders Floor</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* ── NOTIFICATIONS ── */}
      {error && (
        <div role="alert" className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center justify-between text-xs font-bold shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-rose-500 hover:text-rose-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-center justify-between text-xs font-bold shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── CREATE / EDIT FORM CARD ── */}
      <div className="bg-white border-2 border-emerald-950/10 rounded-3xl p-6 sm:p-7 shadow-sm mb-8">
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800 font-bold shrink-0 shadow-2xs">
            {editing ? <Edit3 className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900 leading-tight">
              {editing ? `Edit Table: ${form.name || 'Table'}` : 'Add New Dining Table'}
            </h3>
            <p className="text-xs text-slate-500">
              {editing
                ? 'Update table details, seating capacity, or floor location.'
                : 'Enter table details below to add it to your dining floor roster.'}
            </p>
          </div>
        </div>

        <form onSubmit={save} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Table Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Table Name <span className="text-rose-500">*</span>
              </label>
              <input
                aria-label="Table name"
                required
                value={form.name}
                placeholder="e.g. Table 1, Table 2"
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
              />
            </div>

            {/* Code */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Table Code (Short Display)
              </label>
              <input
                aria-label="Table code"
                value={form.code}
                placeholder="e.g. 01, 02, T-1"
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
              />
            </div>

            {/* Capacity */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Guest Capacity (Seats) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  aria-label="Seats"
                  required
                  type="number"
                  min="1"
                  max="100"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
                />
              </div>
            </div>

            {/* Floor / Area */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Floor / Dining Area
              </label>
              <input
                aria-label="Area"
                value={form.area}
                placeholder="e.g. Ground Floor, Balcony, Terrace"
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setForm(empty);
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors"
              >
                Cancel Edit
              </button>
            )}

            <button
              disabled={busy || !branch?.id}
              type="submit"
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white text-xs font-black rounded-xl shadow-xs transition-all active:scale-95 disabled:opacity-50"
            >
              {busy ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>{editing ? 'Save Table Changes' : 'Create Table'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* ── EXISTING CONFIGURED TABLES DIRECTORY ── */}
      <div className="bg-white border border-emerald-950/10 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
          <div>
            <h3 className="text-base font-black text-slate-900">
              Configured Dining Tables ({tables.length})
            </h3>
            <p className="text-xs text-slate-500">
              List of all dining tables currently registered in your system.
            </p>
          </div>
        </div>

        {tables.length === 0 ? (
          <div className="py-12 text-center text-slate-400 space-y-2">
            <UtensilsCrossed className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
            <h4 className="text-sm font-bold text-slate-700">No tables registered yet</h4>
            <p className="text-xs text-slate-400">Use the form above to add your first dining table.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-extrabold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Table Name</th>
                  <th className="py-3 px-4">Floor / Area</th>
                  <th className="py-3 px-4">Capacity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                {tables.map((table) => (
                  <tr key={table.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-900">
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200">
                        {table.code || table.name.replace(/[^0-9]/g, '') || '—'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-slate-900 text-sm">
                      {table.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {table.area || 'Ground Floor'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>{table.capacity || 4} Seats</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase border ${
                          table.status === 'OCCUPIED'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : table.status === 'RESERVED'
                            ? 'bg-purple-50 text-purple-800 border-purple-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {table.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          disabled={busy}
                          onClick={() => handleStartEdit(table)}
                          className="px-2.5 py-1 text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-lg text-xs font-bold transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          disabled={busy || !!table.activeSession}
                          onClick={() => run(() => restaurantApi.deleteTable(table.id))}
                          className="px-2.5 py-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-bold transition-colors disabled:opacity-40"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
