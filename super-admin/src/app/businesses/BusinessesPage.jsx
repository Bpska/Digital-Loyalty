import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Plus,
  Search,
  Filter,
  MoreVertical,
  CheckCircle,
  AlertTriangle,
  Ban,
  ExternalLink,
  Edit2,
  Sliders,
  Download,
  Phone,
  Mail,
  MapPin,
  Calendar,
  ScrollText
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../store/authStore';
import { DataTable } from '../../components/tables/DataTable';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { Input, Select } from '../../components/ui/Input';
import { formatDate, formatCurrency } from '../../lib/utils';

export const BusinessesPage = () => {
  const { hasPermission } = useAuth();
  const canManageBusinesses = hasPermission('businesses:manage');
  const navigate = useNavigate();
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('search') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  // Modals state
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState({ open: false, type: '', business: null });
  const [ownerLogin, setOwnerLogin] = useState(null);
  const [createError, setCreateError] = useState('');

  // Form state for creation / editing
  const [formData, setFormData] = useState({
    name: '',
    category: 'CAFE',
    phone: '',
    email: '',
    address: '',
    subscriptionTier: 'GROWTH',
    city: '',
    state: 'Odisha'
  });

  useEffect(() => {
    fetchBusinesses();
  }, [page, statusFilter]);

  const fetchBusinesses = async () => {
    try {
      setLoading(true);
      const res = await adminService.getBusinesses({
        page,
        limit: 10,
        search,
        status: statusFilter
      });
      setBusinesses(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error('Failed to fetch businesses:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (reason) => {
    const { type, business } = confirmAction;
    if (!business) return;

    try {
      await adminService.updateBusinessStatus(business.id, type, reason);
      setConfirmAction({ open: false, type: '', business: null });
      fetchBusinesses();
    } catch (err) {
      console.error('Status change error:', err);
    }
  };

  const handleCreateBusiness = async (e) => {
    e.preventDefault();
    setCreateError('');
    try {
      const created = await adminService.createBusiness(formData);
      setOwnerLogin((created?.data ?? created)?.ownerLogin || null);
      setCreateModalOpen(false);
      setFormData({
        name: '',
        category: 'CAFE',
        phone: '',
        email: '',
        address: '',
        subscriptionTier: 'GROWTH',
    city: '',
    state: 'Odisha'
      });
      fetchBusinesses();
    } catch (err) {
      setCreateError(err?.response?.data?.error?.message || err?.message || 'Could not create the business.');
    }
  };

  const openBusinessDetails = async (row) => {
    setSelectedBusiness(row);
    setDetailsModalOpen(true);
    setDetailLoading(true);
    try {
      const fresh = await adminService.getBusinessDetail(row.businessCode || row.id);
      if (fresh) {
        setSelectedBusiness(fresh);
      }
    } catch (err) {
      console.error('Failed to load business detail:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Business ID & Name',
      sortable: true,
      render: (val, row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs shrink-0">
            {val?.charAt(0)}
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => openBusinessDetails(row)}
              className="text-left flex flex-wrap items-center gap-1.5 hover:text-brand-teal-700 cursor-pointer"
            >
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                {row.businessCode || '—'}
              </span>
              <span className="text-slate-300 select-none">|</span>
              <span className="font-semibold text-slate-900 truncate">{val}</span>
            </button>
            <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5">{row.id}</p>
          </div>
        </div>
      )
    },
    {
      key: 'category',
      label: 'Vertical',
      sortable: true,
      render: (val) => (
        <span className="text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md font-medium">
          {val}
        </span>
      )
    },
    {
      key: 'status',
      label: 'Tenant Status',
      sortable: true,
      render: (val) => (
        <Badge variant={val === 'ACTIVE' ? 'active' : val === 'PENDING' ? 'pending' : 'suspended'}>
          {val}
        </Badge>
      )
    },
    {
      key: 'subscriptionTier',
      label: 'SaaS Tier',
      sortable: true,
      render: (val) => (
        <span className="text-xs font-mono font-semibold text-brand-teal-700 bg-brand-teal-50 px-2 py-0.5 rounded border border-brand-teal-200">
          {val}
        </span>
      )
    },
    {
      key: 'createdAt',
      label: 'Registered On',
      sortable: true,
      render: (val) => (
        <span className="text-xs text-slate-500 font-mono">
          {formatDate(val)}
        </span>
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
            onClick={() => openBusinessDetails(row)}
          >
            Inspect
          </Button>
          {canManageBusinesses && (row.status !== 'ACTIVE' ? (
            <Button
              size="sm"
              variant="outline"
              className="text-emerald-700 hover:bg-emerald-50"
              onClick={() => setConfirmAction({ open: true, type: 'ACTIVE', business: row })}
            >
              Verify
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="text-rose-700 hover:bg-rose-50"
              onClick={() => setConfirmAction({ open: true, type: 'SUSPENDED', business: row })}
            >
              Suspend
            </Button>
          ))}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
            Registered Business Tenants
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit, onboard, and manage commercial merchant accounts across HeyLane network
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => setCreateModalOpen(true)}
          >
            Provision Business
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
                placeholder="Search by 9-digit Business ID, business name, or slug..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchBusinesses()}
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-teal-700/20 focus:border-brand-teal-700"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:bg-white focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="PENDING">Pending Review</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>

          <Button variant="secondary" size="sm" onClick={fetchBusinesses}>
            Filter
          </Button>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <DataTable
          columns={columns}
          data={businesses}
          loading={loading}
          totalItems={total}
          currentPage={page}
          onPageChange={setPage}
          searchPlaceholder="Search in directory..."
        />
      </Card>

      {/* Inspect Business Drawer / Modal */}
      <Modal
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        title="Business Tenant Profile"
        description="Comprehensive configuration and audit snapshot"
      >
        {selectedBusiness && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-brand-teal-700 text-white font-bold text-lg flex items-center justify-center shrink-0">
                {selectedBusiness.name?.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-base font-bold text-slate-900 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-extrabold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Business ID: {selectedBusiness.businessCode || '—'}
                    </span>
                    <span className="text-slate-300">|</span>
                    <span>{selectedBusiness.name}</span>
                  </h4>
                  <Badge variant={selectedBusiness.status === 'ACTIVE' ? 'active' : 'pending'}>
                    {selectedBusiness.status}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedBusiness.category}
                  {detailLoading ? ' · Refreshing from server...' : ''}
                </p>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5 font-mono">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {selectedBusiness.phone}
                  </span>
                  <span className="flex items-center gap-1.5 font-mono">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {selectedBusiness.email}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {selectedBusiness.address}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg border border-slate-200 bg-white">
                <span className="text-slate-400 block mb-1">Subscription Plan</span>
                <span className="font-semibold text-brand-teal-700 text-sm font-mono">
                  {selectedBusiness.subscriptionTier}
                </span>
              </div>
              <div className="p-3 rounded-lg border border-slate-200 bg-white">
                <span className="text-slate-400 block mb-1">Tenant Onboarding Date</span>
                <span className="font-semibold text-slate-800 text-sm font-mono">
                  {formatDate(selectedBusiness.createdAt)}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
              <p className="font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Loyalty Rules Policy
              </p>
              <p className="mt-1 text-[11px] text-amber-700">
                This merchant's stamp cards and points exchange ratios are subject to global platform limits configured in System Settings.
              </p>
            </div>

            <div className="flex justify-between items-center gap-2 pt-2 border-t border-slate-100">
              {selectedBusiness.businessCode ? (
                <Button
                  variant="outline"
                  size="sm"
                  icon={ScrollText}
                  onClick={() => {
                    setDetailsModalOpen(false);
                    navigate(`/audit-logs?businessId=${encodeURIComponent(selectedBusiness.businessCode)}`);
                  }}
                >
                  View Business Audit Logs
                </Button>
              ) : (
                <span />
              )}
              <Button variant="secondary" onClick={() => setDetailsModalOpen(false)}>
                Dismiss
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Provision New Business Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Provision New Commercial Tenant"
        description="Creates a verified business merchant account on the HeyLane engine"
      >
        <form onSubmit={handleCreateBusiness} className="space-y-3">
          <Input
            label="Trading / Business Name"
            required
            placeholder="e.g. Mayfair Lagoon Cafe"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Industry Vertical"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              options={[
                { value: 'Restaurant & Dining', label: 'Restaurant & Dining' },
                { value: 'CAFE', label: 'Cafe & Bakery' },
                { value: 'Salon & Spa', label: 'Salon & Spa' },
                { value: 'Fitness & Gym', label: 'Fitness & Gym' },
                { value: 'Retail & Fashion', label: 'Retail & Fashion' },
              ]}
            />
            <Select
              label="SaaS Plan"
              value={formData.subscriptionTier}
              onChange={(e) => setFormData({ ...formData, subscriptionTier: e.target.value })}
              options={[
                { value: 'STARTER', label: 'Starter Tier (₹1,999/mo)' },
                { value: 'GROWTH', label: 'Growth Tier (₹4,999/mo)' },
                { value: 'ENTERPRISE', label: 'Enterprise Tier (₹12,999/mo)' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Primary Phone"
              required
              placeholder="+91 98765 43210"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
            <Input
              label="Official Email"
              type="email"
              required
              placeholder="contact@business.in"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <Input
            label="Commercial Address"
            required
            placeholder="Plot 104, Saheed Nagar, Bhubaneswar"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input label="City" required placeholder="Bhubaneswar" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} />
            <Input label="State" required value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })} />
          </div>

          {createError && <p role="alert" className="text-sm text-red-600">{createError}</p>}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Confirm & Provision
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(ownerLogin)} onClose={() => setOwnerLogin(null)} title="Owner login" description="Give these to the business owner.">
        {ownerLogin && (
          <div className="space-y-2 text-sm">
            <p>Email: <strong className="break-all">{ownerLogin.email}</strong></p>
            {ownerLogin.temporaryPassword
              ? <><p>Temporary password: <code className="rounded bg-slate-100 px-2 py-1 font-bold break-all">{ownerLogin.temporaryPassword}</code></p><p className="text-slate-500">It is shown only once. The owner should change it after signing in.</p></>
              : <p className="text-slate-500">This email already had an account. It keeps its current password.</p>}
            <div className="flex justify-end pt-2"><Button variant="primary" type="button" onClick={() => setOwnerLogin(null)}>Done</Button></div>
          </div>
        )}
      </Modal>

      {/* Confirmation Modal with Mandatory Reason */}
      <ConfirmModal
        isOpen={confirmAction.open}
        onClose={() => setConfirmAction({ open: false, type: '', business: null })}
        onConfirm={handleStatusChange}
        title={confirmAction.type === 'ACTIVE' ? 'Verify and Activate Business' : 'Suspend Merchant Account'}
        description={`Are you sure you want to change status to ${confirmAction.type} for "${confirmAction.business?.name}"?`}
        confirmText={confirmAction.type === 'ACTIVE' ? 'Activate Tenant' : 'Suspend Tenant'}
        variant={confirmAction.type === 'ACTIVE' ? 'primary' : 'danger'}
        requireReason={true}
      />
    </div>
  );
};
