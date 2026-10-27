import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  Plus,
  Check,
  Calendar,
  AlertCircle,
  Building2,
  TrendingUp,
  ShieldAlert
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { DataTable } from '../../components/tables/DataTable';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import { formatCurrency, formatDate } from '../../lib/utils';

export const SubscriptionsPage = () => {
  const [plans, setPlans] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createPlanModalOpen, setCreatePlanModalOpen] = useState(false);

  const [newPlan, setNewPlan] = useState({
    name: '',
    priceMonthly: '',
    tier: 'CUSTOM',
    features: ''
  });

  useEffect(() => {
    loadSubscriptions();
  }, []);

  const loadSubscriptions = async () => {
    try {
      setLoading(true);
      const [plansData, subscribersData] = await Promise.all([
        adminService.getSubscriptionPlans(),
        adminService.getBusinessSubscriptions()
      ]);
      setPlans(plansData || []);
      setSubscribers(subscribersData || []);
    } catch (err) {
      console.error('Failed to load subscriptions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newPlan,
        priceMonthly: parseFloat(newPlan.priceMonthly),
        features: newPlan.features.split(',').map((f) => f.trim())
      };
      await adminService.createSubscriptionPlan(payload);
      setCreatePlanModalOpen(false);
      setNewPlan({ name: '', priceMonthly: '', tier: 'CUSTOM', features: '' });
      loadSubscriptions();
    } catch (err) {
      console.error('Failed to create subscription plan:', err);
    }
  };

  const subscriberColumns = [
    {
      key: 'businessName',
      label: 'Subscribed Business',
      sortable: true,
      render: (val, row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-xs text-slate-700">
            {val?.charAt(0)}
          </div>
          <div>
            <p className="font-semibold text-slate-900">{val}</p>
            <p className="text-[11px] text-slate-400 font-mono">{row.businessId}</p>
          </div>
        </div>
      )
    },
    {
      key: 'plan',
      label: 'Active Plan Tier',
      sortable: true,
      render: (val) => (
        <span className="text-xs font-mono font-semibold text-brand-teal-700 bg-brand-teal-50 px-2 py-0.5 rounded border border-brand-teal-200">
          {val}
        </span>
      )
    },
    {
      key: 'status',
      label: 'Billing Status',
      sortable: true,
      render: (val) => (
        <Badge variant={val === 'ACTIVE' ? 'active' : 'warning'}>
          {val}
        </Badge>
      )
    },
    {
      key: 'renewalDate',
      label: 'Next Renewal / Expiry',
      sortable: true,
      render: (val) => (
        <span className="text-xs font-mono text-slate-600">{formatDate(val)}</span>
      )
    },
    {
      key: 'autoRenew',
      label: 'Auto Renew',
      render: (val) => (
        <span className={`text-xs font-medium ${val ? 'text-emerald-600' : 'text-slate-400'}`}>
          {val ? 'Enabled' : 'Manual'}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
            SaaS Subscriptions & Tiers
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure multi-tenant billing tiers, pricing thresholds, and business renewals
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => setCreatePlanModalOpen(true)}
          >
            Create Tier Plan
          </Button>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <Card key={plan.id} className="relative overflow-hidden hover:border-brand-teal-700/40 transition-all">
            {plan.tier === 'GROWTH' && (
              <div className="absolute top-0 right-0 bg-brand-teal-700 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg">
                MOST POPULAR
              </div>
            )}
            <CardHeader className="pb-3">
              <span className="text-xs font-bold font-mono text-brand-teal-700 uppercase tracking-wider">
                {plan.tier}
              </span>
              <CardTitle className="text-xl mt-1">{plan.name}</CardTitle>
              <div className="mt-2 flex items-baseline">
                <span className="text-3xl font-extrabold font-mono text-slate-900">
                  {formatCurrency(plan.priceMonthly)}
                </span>
                <span className="text-slate-500 text-xs ml-1">/ month</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="border-t border-slate-100 pt-3 space-y-2">
                <p className="text-xs font-semibold text-slate-600 mb-2">Entitlements:</p>
                {plan.features?.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-slate-600">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Active Subscribers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Active Tenant Subscriptions</CardTitle>
          <CardDescription>Real-time recurring billing status and payment health</CardDescription>
        </CardHeader>
        <DataTable
          columns={subscriberColumns}
          data={subscribers}
          loading={loading}
          searchPlaceholder="Search active subscribers..."
        />
      </Card>

      {/* Create Plan Modal */}
      <Modal
        isOpen={createPlanModalOpen}
        onClose={() => setCreatePlanModalOpen(false)}
        title="Create New Subscription Plan"
        description="Add a new billing tier to the HeyLane commercial catalog"
      >
        <form onSubmit={handleCreatePlan} className="space-y-3">
          <Input
            label="Plan Display Name"
            required
            placeholder="e.g. Hyperlocal Starter Pack"
            value={newPlan.name}
            onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Monthly Fee (₹ INR)"
              type="number"
              required
              placeholder="2999"
              value={newPlan.priceMonthly}
              onChange={(e) => setNewPlan({ ...newPlan, priceMonthly: e.target.value })}
            />
            <Select
              label="Tier Category"
              value={newPlan.tier}
              onChange={(e) => setNewPlan({ ...newPlan, tier: e.target.value })}
              options={[
                { value: 'STARTER', label: 'STARTER' },
                { value: 'GROWTH', label: 'GROWTH' },
                { value: 'ENTERPRISE', label: 'ENTERPRISE' },
                { value: 'CUSTOM', label: 'CUSTOM' }
              ]}
            />
          </div>

          <Input
            label="Features (Comma separated)"
            required
            placeholder="Unlimited QR scans, 5 Staff logins, Priority SLA"
            value={newPlan.features}
            onChange={(e) => setNewPlan({ ...newPlan, features: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setCreatePlanModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Publish Plan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
