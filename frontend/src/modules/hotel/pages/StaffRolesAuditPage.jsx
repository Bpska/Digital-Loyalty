import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, Lock, UserCheck, CheckCircle2, FileText,
  KeyRound, Users, History, AlertCircle, Save
} from 'lucide-react';
import { hotelApi } from '../api/hotelApi';

const AVAILABLE_PERMISSIONS = [
  { id: 'front_desk', label: 'Front Desk Check-in / Out' },
  { id: 'tape_chart', label: 'View & Edit Tape Chart' },
  { id: 'rates_promos', label: 'Update Rates, Deals & Stop-Sells' },
  { id: 'tariff_override', label: 'Manual Tariff & Rate Override' },
  { id: 'folio_billing', label: 'Guest Folio Billing & Payment Collection' },
  { id: 'lock_override', label: 'Night Audit Lock & Rollover' },
  { id: 'payouts_ledger', label: 'Access Financial Payouts & Commission' },
  { id: 'expenses', label: 'Record & View Operational Expenses' },
  { id: 'housekeeping', label: 'Update Room Cleanliness Status' },
  { id: 'maintenance', label: 'Manage Maintenance Tickets & OOO Blocks' },
  { id: 'kyc_police', label: 'Access Guest e-KYC & Police Register' },
  { id: 'audit_logs', label: 'View Immutable Audit Trails & Logs' },
];

export default function StaffRolesAuditPage() {
  const [activeTab, setActiveTab] = useState('rbac'); // 'rbac' | 'audit'
  const [roles, setRoles] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [rData, aData] = await Promise.all([
        hotelApi.getStaffRoles(),
        hotelApi.getAuditLogs(),
      ]);
      setRoles(rData || []);
      setAuditLogs(aData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const showNotice = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleTogglePermission = (roleId, permId) => {
    setRoles((prev) =>
      prev.map((role) => {
        if (role.id !== roleId) return role;
        const exists = role.permissions.includes(permId);
        const newPerms = exists
          ? role.permissions.filter((p) => p !== permId)
          : [...role.permissions, permId];
        return { ...role, permissions: newPerms };
      })
    );
  };

  const handleSaveMatrix = async () => {
    setSaving(true);
    try {
      await hotelApi.updateStaffRoles({ roles });
      showNotice('Staff Role Permission Matrix successfully updated & applied!');
    } catch (err) {
      console.error(err);
      showNotice(err?.message || 'Could not update permission matrix.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Staff Roles, RBAC & Audit Trails</h1>
            <p className="text-sm text-slate-500">
              Role permissions matrix across 6 operational tiers and tamper-evident audit logs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('rbac')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === 'rbac' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Role Permissions Matrix
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === 'audit' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Immutable Audit Trail ({auditLogs.length})
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-teal-50 border border-teal-200 text-teal-800 rounded-xl flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-teal-600" />
          <span className="text-sm font-medium">{notification}</span>
        </div>
      )}

      {activeTab === 'rbac' ? (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Granular Role Permissions Grid</h3>
                <p className="text-xs text-slate-500">
                  Control operational capabilities for each staff tier. Changes apply instantly to active sessions.
                </p>
              </div>
              <button
                onClick={handleSaveMatrix}
                disabled={saving}
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm transition"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving Changes...' : 'Save Permission Matrix'}
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500 font-semibold">
                  <tr>
                    <th className="p-3.5 min-w-[200px]">Permission Capability</th>
                    {roles.map((r) => (
                      <th key={r.id} className="p-3.5 text-center min-w-[120px]">
                        <span className="block font-bold text-slate-900">{r.roleName}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {AVAILABLE_PERMISSIONS.map((perm) => (
                    <tr key={perm.id} className="hover:bg-slate-50/60">
                      <td className="p-3.5 font-medium text-slate-800 text-xs">
                        {perm.label}
                      </td>
                      {roles.map((r) => {
                        const isOwner = r.roleName.toLowerCase().includes('owner');
                        const isChecked = isOwner || r.permissions.includes('all') || r.permissions.includes(perm.id);
                        return (
                          <td key={r.id} className="p-3.5 text-center">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={isOwner}
                              onChange={() => handleTogglePermission(r.id, perm.id)}
                              className="w-4 h-4 text-teal-600 rounded focus:ring-teal-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* IMMUTABLE AUDIT LOGS */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-slate-900">Security & Operational Action Audit Trail</h3>
              <p className="text-xs text-slate-500">
                Tamper-evident chronological logs of rate overrides, no-shows, audit locks, and discounts
              </p>
            </div>
            <div className="text-xs px-3 py-1 bg-slate-100 rounded-full font-mono text-slate-600">
              LAN IP & Machine Signature Verified
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500 font-semibold">
                <tr>
                  <th className="p-3.5">Timestamp</th>
                  <th className="p-3.5">Staff User</th>
                  <th className="p-3.5">Action Event</th>
                  <th className="p-3.5">Target Entity</th>
                  <th className="p-3.5">Activity Details</th>
                  <th className="p-3.5 font-mono text-xs">Terminal / IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="p-3.5 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {log.createdAt}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-900 text-xs">
                      {log.userName}
                    </td>
                    <td className="p-3.5">
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                        {log.actionType}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs font-mono text-slate-600">
                      {log.entityType}
                    </td>
                    <td className="p-3.5 text-xs text-slate-700 max-w-md">
                      {log.details}
                    </td>
                    <td className="p-3.5 font-mono text-xs text-slate-400">
                      <div>{log.ipAddress}</div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[140px]">{log.deviceInfo}</div>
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

