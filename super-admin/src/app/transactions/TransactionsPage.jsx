import React, { useEffect, useState } from 'react';
import {
  Receipt,
  Search,
  Filter,
  CheckCircle,
  Clock,
  RotateCcw,
  Download,
  AlertCircle,
  CreditCard,
  Building2,
  Calendar
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { DataTable } from '../../components/tables/DataTable';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { formatCurrency, formatDate } from '../../lib/utils';

export const TransactionsPage = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [selectedTx, setSelectedTx] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [refundModalOpen, setRefundModalOpen] = useState(false);

  useEffect(() => {
    fetchTransactions();
  }, [page, statusFilter]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const res = await adminService.getTransactions({
        page,
        limit: 10,
        search,
        status: statusFilter
      });
      setTransactions(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error('Failed to load transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefund = async (reason) => {
    if (!selectedTx) return;
    try {
      await adminService.refundTransaction(selectedTx.id, reason);
      setRefundModalOpen(false);
      setSelectedTx(null);
      fetchTransactions();
    } catch (err) {
      console.error('Refund processing error:', err);
    }
  };

  const columns = [
    {
      key: 'id',
      label: 'Transaction ID / Gateway Ref',
      sortable: true,
      render: (val, row) => (
        <div>
          <span className="font-mono text-xs font-semibold text-slate-800">{val}</span>
          <p className="text-[10px] font-mono text-slate-400">{row.gatewayRef}</p>
        </div>
      )
    },
    {
      key: 'businessName',
      label: 'Merchant Recipient',
      sortable: true,
      render: (val, row) => (
        <span className="font-medium text-xs text-slate-800">{val}</span>
      )
    },
    {
      key: 'customerName',
      label: 'Customer Payer',
      sortable: true,
      render: (val) => (
        <span className="text-xs text-slate-600">{val}</span>
      )
    },
    {
      key: 'amount',
      label: 'Gross Amount',
      sortable: true,
      render: (val) => (
        <span className="font-mono text-xs font-bold text-slate-900">
          {formatCurrency(val)}
        </span>
      )
    },
    {
      key: 'paymentMethod',
      label: 'Method',
      render: (val) => (
        <span className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
          {val}
        </span>
      )
    },
    {
      key: 'status',
      label: 'Payment State',
      sortable: true,
      render: (val) => (
        <Badge
          variant={
            val === 'SUCCESS' ? 'active' : val === 'PENDING' ? 'pending' : 'suspended'
          }
        >
          {val}
        </Badge>
      )
    },
    {
      key: 'createdAt',
      label: 'Timestamp',
      sortable: true,
      render: (val) => (
        <span className="text-xs font-mono text-slate-500">{formatDate(val)}</span>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-1.5 justify-end">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSelectedTx(row);
              setDetailsModalOpen(true);
            }}
          >
            Details
          </Button>
          {row.status === 'SUCCESS' && (
            <Button
              size="sm"
              variant="outline"
              className="text-amber-700 hover:bg-amber-50"
              onClick={() => {
                setSelectedTx(row);
                setRefundModalOpen(true);
              }}
            >
              Refund
            </Button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
            Financial Transactions & Settlement Logs
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit payment gateway captures, platform commissions, and customer dispute refunds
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
                placeholder="Search transaction ID, gateway ref, or customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchTransactions()}
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-teal-700/20 focus:border-brand-teal-700"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:bg-white focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="SUCCESS">Success Only</option>
              <option value="PENDING">Pending</option>
              <option value="REFUNDED">Refunded</option>
            </select>
          </div>

          <Button variant="secondary" size="sm" onClick={fetchTransactions}>
            Filter
          </Button>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card>
        <DataTable
          columns={columns}
          data={transactions}
          loading={loading}
          totalItems={total}
          currentPage={page}
          onPageChange={setPage}
          searchPlaceholder="Search transactions..."
        />
      </Card>

      {/* Transaction Details Modal */}
      <Modal
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        title="Transaction Ledger Details"
        description="Payment gateway snapshot and ledger confirmation"
      >
        {selectedTx && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 font-mono">Reference</span>
                  <p className="font-mono font-bold text-sm text-slate-800">{selectedTx.id}</p>
                </div>
                <Badge variant={selectedTx.status === 'SUCCESS' ? 'active' : 'suspended'}>
                  {selectedTx.status}
                </Badge>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Gateway Ref</span>
                  <span className="font-mono text-slate-700 font-medium">{selectedTx.gatewayRef}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Settlement Method</span>
                  <span className="font-mono text-slate-700 font-medium">{selectedTx.paymentMethod}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Merchant Recipient</span>
                  <span className="text-slate-800 font-medium">{selectedTx.businessName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Gross Settled Amount</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {formatCurrency(selectedTx.amount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="secondary" onClick={() => setDetailsModalOpen(false)}>
                Dismiss
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Refund Confirmation Modal */}
      <ConfirmModal
        isOpen={refundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        onConfirm={handleRefund}
        title="Initiate Gateway Refund"
        description={`Refund ${formatCurrency(selectedTx?.amount || 0)} back to customer ${selectedTx?.customerName}? This will reverse the transaction and append an immutable audit log entry.`}
        confirmText="Execute Refund"
        variant="amber"
        requireReason={true}
      />
    </div>
  );
};
