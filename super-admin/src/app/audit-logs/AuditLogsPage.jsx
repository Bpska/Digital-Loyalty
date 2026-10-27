import React, { useEffect, useState } from 'react';
import {
  ScrollText,
  Search,
  Filter,
  ShieldAlert,
  CheckCircle,
  Clock,
  Terminal,
  User,
  ExternalLink,
  Download
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { DataTable } from '../../components/tables/DataTable';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { formatDate, exportToCsv } from '../../lib/utils';

export const AuditLogsPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [selectedLog, setSelectedLog] = useState(null);
  const [inspectModalOpen, setInspectModalOpen] = useState(false);

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await adminService.getAuditLogs({
        page,
        limit: 15,
        action: actionFilter
      });
      setLogs(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    exportToCsv('heylane_immutable_audit_logs.csv', logs);
  };

  const columns = [
    {
      key: 'timestamp',
      label: 'Timestamp (UTC)',
      sortable: true,
      render: (val) => (
        <span className="text-xs font-mono text-slate-600">{formatDate(val)}</span>
      )
    },
    {
      key: 'actor',
      label: 'Administrator Actor',
      sortable: true,
      render: (val, row) => (
        <div>
          <p className="font-semibold text-xs text-slate-900">{val}</p>
          <p className="text-[10px] font-mono text-slate-400">{row.ipAddress}</p>
        </div>
      )
    },
    {
      key: 'action',
      label: 'Security Action',
      sortable: true,
      render: (val) => {
        const isDestructive = val.includes('SUSPEND') || val.includes('REFUND');
        return (
          <span
            className={`text-[11px] font-mono px-2 py-0.5 rounded border font-semibold ${
              isDestructive
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-brand-teal-50 text-brand-teal-700 border-brand-teal-200'
            }`}
          >
            {val}
          </span>
        );
      }
    },
    {
      key: 'target',
      label: 'Target Entity',
      sortable: true,
      render: (val) => (
        <span className="text-xs font-mono text-slate-700">{val}</span>
      )
    },
    {
      key: 'status',
      label: 'Result',
      sortable: true,
      render: (val) => (
        <Badge variant={val === 'SUCCESS' ? 'active' : 'suspended'}>
          {val}
        </Badge>
      )
    },
    {
      key: 'details',
      label: 'Justification Reason',
      render: (val) => (
        <span className="text-xs text-slate-500 italic line-clamp-1">
          {val || 'System event'}
        </span>
      )
    },
    {
      key: 'inspect',
      label: '',
      render: (_, row) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setSelectedLog(row);
            setInspectModalOpen(true);
          }}
        >
          View JSON
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
            Immutable Administrative Audit Trail
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cryptographically sealed activity log of all sensitive root operations, status changes, and ledger adjustments
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" icon={Download} onClick={handleExport}>
            Export Audit Logs
          </Button>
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
                placeholder="Search actor email, IP address, or target ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-teal-700/20 focus:border-brand-teal-700"
              />
            </div>

            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:bg-white focus:outline-none"
            >
              <option value="">All Action Types</option>
              <option value="BUSINESS_STATUS_CHANGE">BUSINESS_STATUS_CHANGE</option>
              <option value="USER_SUSPEND">USER_SUSPEND</option>
              <option value="TRANSACTION_REFUND">TRANSACTION_REFUND</option>
              <option value="REWARD_CREATED">REWARD_CREATED</option>
            </select>
          </div>

          <Button variant="secondary" size="sm" onClick={fetchLogs}>
            Filter
          </Button>
        </CardContent>
      </Card>

      {/* Audit Log Table */}
      <Card>
        <DataTable
          columns={columns}
          data={logs}
          loading={loading}
          totalItems={total}
          currentPage={page}
          onPageChange={setPage}
          searchPlaceholder="Filter audit records..."
        />
      </Card>

      {/* Inspect JSON Payload Modal */}
      <Modal
        isOpen={inspectModalOpen}
        onClose={() => setInspectModalOpen(false)}
        title="Audit Record Payload & Signatures"
        description="Tamper-evident record metadata"
      >
        {selectedLog && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto max-h-72">
              <pre>{JSON.stringify(selectedLog, null, 2)}</pre>
            </div>

            <div className="text-[11px] text-slate-500 space-y-1">
              <p>• Log record timestamped by server clock with monotonic verification.</p>
              <p>• Captured under Super Admin session token with IP binding.</p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="secondary" onClick={() => setInspectModalOpen(false)}>
                Dismiss
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
