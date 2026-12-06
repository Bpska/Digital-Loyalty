import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ScrollText,
  Search,
  Building2,
  AlertCircle,
  Download,
  X,
  RefreshCw,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { apiError } from '../../lib/api';
import { DataTable } from '../../components/tables/DataTable';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { formatDate, exportToCsv } from '../../lib/utils';

const BUSINESS_ID_REGEX = /^[1-9]\d{8}$/;
const PAGE_LIMIT = 15;

export const AuditLogsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialBusinessId = (searchParams.get('businessId') || '').trim();

  const [businessIdInput, setBusinessIdInput] = useState(initialBusinessId);
  const [activeBusinessId, setActiveBusinessId] = useState(
    BUSINESS_ID_REGEX.test(initialBusinessId) ? initialBusinessId : '',
  );
  const [validationError, setValidationError] = useState(
    initialBusinessId && !BUSINESS_ID_REGEX.test(initialBusinessId)
      ? 'Invalid Business ID. Enter an exact 9-digit Business ID (100000000–999999999).'
      : '',
  );
  const [unknownBusinessId, setUnknownBusinessId] = useState('');
  const [requestError, setRequestError] = useState('');
  const [matchedBusiness, setMatchedBusiness] = useState(null);

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [selectedLog, setSelectedLog] = useState(null);
  const [inspectModalOpen, setInspectModalOpen] = useState(false);

  const fetchLogs = async (targetBizId = activeBusinessId, targetPage = page, targetAction = actionFilter) => {
    setLoading(true);
    setRequestError('');
    setUnknownBusinessId('');

    try {
      if (targetBizId) {
        const res = await adminService.getBusinessAuditLogs(targetBizId, {
          page: targetPage,
          limit: PAGE_LIMIT,
          action: targetAction,
        });
        setMatchedBusiness(res.business || null);
        setLogs(res.items || []);
        setTotal(res.total || 0);
      } else {
        const res = await adminService.getAuditLogs({
          page: targetPage,
          limit: PAGE_LIMIT,
          action: targetAction,
        });
        setMatchedBusiness(null);
        setLogs(res.items || []);
        setTotal(res.total || 0);
      }
    } catch (err) {
      const status = err?.response?.status;
      if (targetBizId && status === 404) {
        setMatchedBusiness(null);
        setLogs([]);
        setTotal(0);
        setUnknownBusinessId(targetBizId);
      } else if (targetBizId && status === 400) {
        setMatchedBusiness(null);
        setLogs([]);
        setTotal(0);
        setValidationError(apiError(err));
      } else {
        setRequestError(apiError(err));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const paramBiz = (searchParams.get('businessId') || '').trim();
    if (!paramBiz) return;
    setBusinessIdInput(paramBiz);
    if (BUSINESS_ID_REGEX.test(paramBiz)) {
      setValidationError('');
      setActiveBusinessId(paramBiz);
    } else {
      setActiveBusinessId('');
      setValidationError('Invalid Business ID. Enter an exact 9-digit Business ID (100000000–999999999).');
    }
  }, [searchParams]);

  useEffect(() => {
    if (validationError && businessIdInput.trim() && !activeBusinessId) {
      setLoading(false);
      return;
    }
    fetchLogs(activeBusinessId, page, actionFilter);
  }, [activeBusinessId, page, actionFilter]);

  const handleBusinessSearchSubmit = (e) => {
    e.preventDefault();
    const domVal = e.currentTarget?.elements?.businessId?.value;
    const trimmed = String(domVal !== undefined ? domVal : businessIdInput).trim();
    if (trimmed !== businessIdInput) setBusinessIdInput(trimmed);

    if (!trimmed) {
      setValidationError('');
      setUnknownBusinessId('');
      setRequestError('');
      setPage(1);
      setActiveBusinessId('');
      setSearchParams({});
      if (activeBusinessId === '') {
        fetchLogs('', 1, actionFilter);
      }
      return;
    }

    if (!BUSINESS_ID_REGEX.test(trimmed)) {
      setValidationError(
        'Invalid Business ID. Enter an exact 9-digit Business ID between 100000000 and 999999999.',
      );
      setUnknownBusinessId('');
      setRequestError('');
      setMatchedBusiness(null);
      setLogs([]);
      setTotal(0);
      return;
    }

    setValidationError('');
    setUnknownBusinessId('');
    setRequestError('');
    setPage(1);
    setSearchParams({ businessId: trimmed });
    if (activeBusinessId === trimmed && page === 1) {
      fetchLogs(trimmed, 1, actionFilter);
    } else {
      setActiveBusinessId(trimmed);
    }
  };

  const handleClearBusinessSearch = () => {
    setBusinessIdInput('');
    setValidationError('');
    setUnknownBusinessId('');
    setRequestError('');
    setMatchedBusiness(null);
    setPage(1);
    setSearchParams({});
    if (activeBusinessId === '') {
      fetchLogs('', 1, actionFilter);
    } else {
      setActiveBusinessId('');
    }
  };

  const handleExport = () => {
    const prefix = matchedBusiness?.businessCode
      ? `heylane_audit_${matchedBusiness.businessCode}`
      : 'heylane_immutable_audit_logs';
    exportToCsv(`${prefix}.csv`, logs);
  };

  const openLogDetail = (row) => {
    setSelectedLog(row);
    setInspectModalOpen(true);
  };

  const columns = [
    {
      key: 'timestamp',
      label: 'Timestamp',
      render: (val) => (
        <span className="text-xs font-mono text-slate-600 whitespace-nowrap">{formatDate(val)}</span>
      ),
    },
    {
      key: 'actor',
      label: 'Actor',
      render: (val, row) => (
        <div>
          <p className="font-semibold text-xs text-slate-900">{val}</p>
          <p className="text-[10px] font-mono text-slate-500">
            {row.actorRole || 'SYSTEM'} · {row.sourcePanel || 'SYSTEM'}
            {row.businessCode && !matchedBusiness ? ` · ID ${row.businessCode}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      render: (val) => {
        const isDestructive =
          val?.includes('DELETE') || val?.includes('SUSPEND') || val?.includes('FAILED') || val?.includes('REMOVE');
        return (
          <span
            className={`text-[11px] font-mono px-2 py-0.5 rounded border font-semibold ${isDestructive
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-brand-teal-50 text-brand-teal-700 border-brand-teal-200'
              }`}
          >
            {val}
          </span>
        );
      },
    },
    {
      key: 'target',
      label: 'Affected Record',
      render: (val) => <span className="text-xs font-mono text-slate-700">{val}</span>,
    },
    {
      key: 'outcome',
      label: 'Outcome',
      render: (val, row) => {
        const out = val || row.status || 'SUCCESS';
        return (
          <Badge variant={out === 'SUCCESS' ? 'active' : 'suspended'}>
            {out}
          </Badge>
        );
      },
    },
    {
      key: 'inspect',
      label: '',
      render: (_, row) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={(ev) => {
            ev.stopPropagation();
            openLogDetail(row);
          }}
        >
          Details
        </Button>
      ),
    },
  ];

  const showEmptyKnownBusiness =
    !loading &&
    !validationError &&
    !unknownBusinessId &&
    !requestError &&
    Boolean(matchedBusiness) &&
    logs.length === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
            Immutable Administrative Audit Trail
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Append-only activity log across business registrations, profile updates, records, staff changes, and Master Panel operations
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" icon={Download} onClick={handleExport} disabled={!logs.length}>
            Export Audit Logs
          </Button>
        </div>
      </div>

      {/* Exact 9-Digit Business ID Search & Action Filter */}
      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={handleBusinessSearchSubmit}
            className="flex flex-col md:flex-row md:items-end gap-3"
          >
            <div className="flex-1">
              <label
                htmlFor="audit-business-id-input"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Business ID
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="audit-business-id-input"
                  name="businessId"
                  type="text"
                  inputMode="numeric"
                  maxLength={9}
                  placeholder="Enter exact 9-digit Business ID (e.g. 482731650)"
                  value={businessIdInput}
                  onChange={(e) => {
                    setBusinessIdInput(e.target.value);
                    if (validationError) setValidationError('');
                  }}
                  className="w-full pl-9 pr-8 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-teal-700/20 focus:border-brand-teal-700"
                />
                {businessIdInput && (
                  <button
                    type="button"
                    aria-label="Clear Business ID"
                    onClick={handleClearBusinessSearch}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="w-full md:w-56">
              <label
                htmlFor="audit-action-filter"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Action Filter
              </label>
              <select
                id="audit-action-filter"
                value={actionFilter}
                onChange={(e) => {
                  setPage(1);
                  setActionFilter(e.target.value);
                }}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:bg-white focus:outline-none"
              >
                <option value="">All activities</option>
                <option value="BUSINESS_REGISTERED">Business registration</option>
                <option value="BUSINESS_PROFILE_UPDATED">Business profile changes</option>
                <option value="BRANCH_UPDATED">Branch changes</option>
                <option value="BUSINESS_STATUS">Business status changes</option>
                <option value="STAFF_">Internal staff changes</option>
                <option value="STAFF">Business staff changes</option>
                <option value="SALE_FINALIZED">Finalized sales</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="primary" size="sm" type="submit">
                Search Business ID
              </Button>
              {activeBusinessId && (
                <Button variant="secondary" size="sm" type="button" onClick={handleClearBusinessSearch}>
                  All Logs
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* State 1: Invalid 9-Digit Business ID */}
      {validationError && (
        <div
          role="alert"
          data-testid="audit-invalid-id"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="font-semibold">{validationError}</span>
        </div>
      )}

      {/* State 2: Unknown Business (Valid 9-digit ID not assigned to any business) */}
      {unknownBusinessId && !validationError && (
        <Card>
          <CardContent
            data-testid="audit-unknown-business"
            className="py-10 px-6 text-center space-y-2"
          >
            <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-900">
              Unknown Business ID: <span className="font-mono">{unknownBusinessId}</span>
            </p>
            <p className="text-xs text-slate-500">
              No registered business matches the 9-digit Business ID <span className="font-mono font-semibold">{unknownBusinessId}</span>.
            </p>
          </CardContent>
        </Card>
      )}

      {/* State 4: Request Failure */}
      {requestError && !validationError && !unknownBusinessId && (
        <div
          role="alert"
          data-testid="audit-request-failure"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Failed to load audit records: {requestError}</span>
          </div>
          <Button
            size="sm"
            variant="secondary"
            icon={RefreshCw}
            onClick={() => fetchLogs(activeBusinessId, page, actionFilter)}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Matched Business Header (ID first, business name second above results) */}
      {matchedBusiness && !validationError && !unknownBusinessId && (
        <div
          data-testid="matched-business-header"
          className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-mono font-extrabold text-emerald-900">
              Business ID: {matchedBusiness.businessCode}
            </span>
            <span className="text-emerald-400 font-bold">|</span>
            <span className="font-bold text-slate-900">{matchedBusiness.name}</span>
            {matchedBusiness.category && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-slate-600">
                {matchedBusiness.category}
              </span>
            )}
          </div>
          <span className="text-xs font-mono font-semibold text-emerald-800">
            {total} {total === 1 ? 'audit event' : 'audit events'}
          </span>
        </div>
      )}

      {/* State 3: Known Business with No Audit Records vs Results Table */}
      {!validationError && !unknownBusinessId && !requestError && (
        showEmptyKnownBusiness ? (
          <Card>
            <CardContent
              data-testid="audit-empty-business"
              className="py-10 px-6 text-center space-y-1.5"
            >
              <ScrollText className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-800">
                No audit records found for {matchedBusiness.businessCode} | {matchedBusiness.name}
              </p>
              <p className="text-xs text-slate-500">
                {actionFilter
                  ? `No events match action filter "${actionFilter}" for this business.`
                  : 'This business exists, and no matching activity has been recorded yet.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <DataTable
              columns={columns}
              data={logs}
              loading={loading}
              pageSize={PAGE_LIMIT}
              totalItems={total}
              currentPage={page}
              onPageChange={setPage}
              onRowClick={openLogDetail}
              searchPlaceholder="Filter audit records..."
            />
          </Card>
        )
      )}

      {/* Event Details Modal */}
      <Modal
        isOpen={inspectModalOpen}
        onClose={() => setInspectModalOpen(false)}
        title="Audit Event Details"
        description="Append-only server-verified audit record"
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 block">Business</span>
                <span className="font-mono font-bold text-slate-900">
                  {selectedLog.businessCode
                    ? `${selectedLog.businessCode}${selectedLog.businessName ? ` | ${selectedLog.businessName}` : ''}`
                    : 'Platform / Global'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Server Timestamp</span>
                <span className="font-mono text-slate-800">{formatDate(selectedLog.timestamp)}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Actor &amp; Role</span>
                <span className="font-semibold text-slate-800">
                  {selectedLog.actor} · <span className="font-mono">{selectedLog.actorRole || 'SYSTEM'}</span>
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Originating Panel &amp; Outcome</span>
                <span className="font-mono text-slate-800">
                  {selectedLog.sourcePanel || 'SYSTEM'} · {selectedLog.outcome || selectedLog.status}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Action</span>
                <span className="font-mono font-semibold text-brand-teal-700">{selectedLog.action}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Affected Record</span>
                <span className="font-mono text-slate-800">
                  {selectedLog.entityType}
                  {selectedLog.recordId ? ` (${selectedLog.recordId})` : ''}
                </span>
              </div>
              {selectedLog.changedFields?.length > 0 && (
                <div className="sm:col-span-2">
                  <span className="text-slate-400 block">Changed Fields</span>
                  <span className="font-mono text-slate-900">{selectedLog.changedFields.join(', ')}</span>
                </div>
              )}
            </div>

            {selectedLog.before !== null && selectedLog.before !== undefined && (
              <div>
                <span className="font-semibold text-slate-600 block mb-1">Before (Redacted)</span>
                <div className="p-2.5 rounded-lg bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto max-h-40">
                  <pre>{JSON.stringify(selectedLog.before, null, 2)}</pre>
                </div>
              </div>
            )}

            {selectedLog.after !== null && selectedLog.after !== undefined && (
              <div>
                <span className="font-semibold text-slate-600 block mb-1">After / Event Payload (Redacted)</span>
                <div className="p-2.5 rounded-lg bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto max-h-48">
                  <pre>{JSON.stringify(selectedLog.after, null, 2)}</pre>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="secondary" onClick={() => setInspectModalOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
