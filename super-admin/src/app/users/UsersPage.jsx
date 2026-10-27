import React, { useEffect, useState } from 'react';
import {
  Users,
  Search,
  Filter,
  Shield,
  UserCheck,
  UserX,
  Phone,
  Mail,
  Coins,
  Calendar,
  Lock
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { DataTable } from '../../components/tables/DataTable';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { formatDate } from '../../lib/utils';

export const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [selectedUser, setSelectedUser] = useState(null);
  const [inspectModalOpen, setInspectModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState({ open: false, type: '', user: null });

  useEffect(() => {
    fetchUsers();
  }, [page, roleFilter]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await adminService.getUsers({
        page,
        limit: 10,
        search,
        role: roleFilter
      });
      setUsers(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (reason) => {
    const { type, user } = confirmAction;
    if (!user) return;
    try {
      await adminService.updateUserStatus(user.id, type, reason);
      setConfirmAction({ open: false, type: '', user: null });
      fetchUsers();
    } catch (err) {
      console.error('Status change error:', err);
    }
  };

  const columns = [
    {
      key: 'fullName',
      label: 'User Name',
      sortable: true,
      render: (val, row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-xs text-slate-700">
            {val?.charAt(0) || 'U'}
          </div>
          <div>
            <p className="font-semibold text-slate-900 cursor-pointer hover:text-brand-teal-700" onClick={() => { setSelectedUser(row); setInspectModalOpen(true); }}>
              {val}
            </p>
            <p className="text-[11px] text-slate-400 font-mono">{row.email}</p>
          </div>
        </div>
      )
    },
    {
      key: 'phone',
      label: 'Mobile Number',
      sortable: true,
      render: (val) => (
        <span className="text-xs font-mono text-slate-700">{val}</span>
      )
    },
    {
      key: 'role',
      label: 'Assigned Role',
      sortable: true,
      render: (val) => {
        const color =
          val === 'SUPER_ADMIN'
            ? 'bg-rose-50 text-rose-700 border-rose-200'
            : val === 'BUSINESS_ADMIN'
            ? 'bg-brand-teal-50 text-brand-teal-700 border-brand-teal-200'
            : 'bg-slate-100 text-slate-700 border-slate-200';
        return (
          <span className={`text-[11px] font-mono px-2 py-0.5 rounded border font-semibold ${color}`}>
            {val}
          </span>
        );
      }
    },
    {
      key: 'status',
      label: 'Account Status',
      sortable: true,
      render: (val) => (
        <Badge variant={val === 'ACTIVE' ? 'active' : 'suspended'}>
          {val}
        </Badge>
      )
    },
    {
      key: 'loyaltyPoints',
      label: 'Coin Balance',
      sortable: true,
      render: (val) => (
        <div className="flex items-center gap-1 font-mono font-semibold text-xs text-amber-600">
          <Coins className="w-3.5 h-3.5" />
          <span>{val ? val.toLocaleString() : 0}</span>
        </div>
      )
    },
    {
      key: 'actions',
      label: 'Security Actions',
      render: (_, row) => (
        <div className="flex items-center gap-1.5 justify-end">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSelectedUser(row);
              setInspectModalOpen(true);
            }}
          >
            Inspect
          </Button>
          {row.role !== 'SUPER_ADMIN' && (
            row.status === 'ACTIVE' ? (
              <Button
                size="sm"
                variant="outline"
                className="text-rose-700 hover:bg-rose-50"
                onClick={() => setConfirmAction({ open: true, type: 'SUSPENDED', user: row })}
              >
                Suspend
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="text-emerald-700 hover:bg-emerald-50"
                onClick={() => setConfirmAction({ open: true, type: 'ACTIVE', user: row })}
              >
                Reactivate
              </Button>
            )
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
            User Accounts & RBAC Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cross-tenant identity management, role-based authorization, and loyalty balances
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="flex flex-1 items-center gap-3 w-full">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by full name, mobile number, or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchUsers()}
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-teal-700/20 focus:border-brand-teal-700"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:bg-white focus:outline-none"
            >
              <option value="">All Roles</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="BUSINESS_ADMIN">BUSINESS_ADMIN</option>
              <option value="CUSTOMER">CUSTOMER</option>
              <option value="DRIVER_PARTNER">DRIVER_PARTNER</option>
            </select>
          </div>

          <Button variant="secondary" size="sm" onClick={fetchUsers}>
            Filter
          </Button>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <DataTable
          columns={columns}
          data={users}
          loading={loading}
          totalItems={total}
          currentPage={page}
          onPageChange={setPage}
          searchPlaceholder="Search user list..."
        />
      </Card>

      {/* User Details Modal */}
      <Modal
        isOpen={inspectModalOpen}
        onClose={() => setInspectModalOpen(false)}
        title="User Identity Profile"
        description="RBAC attributes and transaction wallet status"
      >
        {selectedUser && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-slate-800 text-white font-bold text-lg flex items-center justify-center shrink-0">
                {selectedUser.fullName?.charAt(0)}
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">{selectedUser.fullName}</h4>
                <p className="text-xs text-brand-teal-700 font-mono">{selectedUser.role}</p>
                <p className="text-xs text-slate-500 mt-1">{selectedUser.phone} • {selectedUser.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg border border-slate-200 bg-white">
                <span className="text-slate-400 block mb-1">Universal Loyalty Coins</span>
                <span className="font-semibold text-amber-600 text-base font-mono flex items-center gap-1">
                  <Coins className="w-4 h-4" />
                  {selectedUser.loyaltyPoints?.toLocaleString() || 0}
                </span>
              </div>
              <div className="p-3 rounded-lg border border-slate-200 bg-white">
                <span className="text-slate-400 block mb-1">Created Date</span>
                <span className="font-semibold text-slate-800 text-sm font-mono">
                  {formatDate(selectedUser.createdAt)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="secondary" onClick={() => setInspectModalOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmAction.open}
        onClose={() => setConfirmAction({ open: false, type: '', user: null })}
        onConfirm={handleStatusChange}
        title={confirmAction.type === 'ACTIVE' ? 'Reactivate User Account' : 'Suspend User Account'}
        description={`Are you sure you want to change state to ${confirmAction.type} for ${confirmAction.user?.fullName}?`}
        confirmText={confirmAction.type === 'ACTIVE' ? 'Reactivate' : 'Suspend Account'}
        variant={confirmAction.type === 'ACTIVE' ? 'primary' : 'danger'}
        requireReason={true}
      />
    </div>
  );
};
