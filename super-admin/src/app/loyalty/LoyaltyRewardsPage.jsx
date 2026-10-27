import React, { useEffect, useState } from 'react';
import {
  Gift,
  Coins,
  Plus,
  Sliders,
  CheckCircle,
  Tag,
  Store,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { DataTable } from '../../components/tables/DataTable';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import { formatDate } from '../../lib/utils';

export const LoyaltyRewardsPage = () => {
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [conversionRate, setConversionRate] = useState(10); // 10 points per 100 spent
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [newReward, setNewReward] = useState({
    title: '',
    businessId: 'b-101',
    businessName: 'Mayfair Lagoon Cafe',
    pointsRequired: 100,
    category: 'Food & Beverage',
    description: ''
  });

  useEffect(() => {
    loadRewards();
  }, []);

  const loadRewards = async () => {
    try {
      setLoading(true);
      const data = await adminService.getLoyaltyCatalog();
      setRewards(data || []);
    } catch (err) {
      console.error('Failed to load rewards catalog:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReward = async (e) => {
    e.preventDefault();
    try {
      await adminService.createReward({
        ...newReward,
        pointsRequired: parseInt(newReward.pointsRequired, 10)
      });
      setCreateModalOpen(false);
      setNewReward({
        title: '',
        businessId: 'b-101',
        businessName: 'Mayfair Lagoon Cafe',
        pointsRequired: 100,
        category: 'Food & Beverage',
        description: ''
      });
      loadRewards();
    } catch (err) {
      console.error('Failed to create reward:', err);
    }
  };

  const handleSaveGlobalRule = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const columns = [
    {
      key: 'title',
      label: 'Reward Item',
      sortable: true,
      render: (val, row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-center font-bold text-xs text-purple-700">
            <Gift className="w-4 h-4" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{val}</p>
            <p className="text-[11px] text-slate-400">{row.businessName}</p>
          </div>
        </div>
      )
    },
    {
      key: 'category',
      label: 'Vertical',
      sortable: true,
      render: (val) => (
        <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
          {val}
        </span>
      )
    },
    {
      key: 'pointsRequired',
      label: 'Points Cost',
      sortable: true,
      render: (val) => (
        <div className="flex items-center gap-1 font-mono font-bold text-xs text-amber-600">
          <Coins className="w-3.5 h-3.5" />
          <span>{val} Coins</span>
        </div>
      )
    },
    {
      key: 'status',
      label: 'Catalog Status',
      sortable: true,
      render: (val) => (
        <Badge variant={val === 'ACTIVE' ? 'active' : 'suspended'}>
          {val}
        </Badge>
      )
    },
    {
      key: 'redemptionsCount',
      label: 'Lifetime Claims',
      sortable: true,
      render: (val) => (
        <span className="text-xs font-mono text-slate-600">{val || 0} claims</span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
            Universal Loyalty & Reward Catalog
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage the universal coin exchange rules, merchant stamp cards, and reward voucher availability
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => setCreateModalOpen(true)}
          >
            Create Reward Item
          </Button>
        </div>
      </div>

      {/* Global Loyalty Formula Control Card */}
      <Card className="border-brand-teal-700/30 bg-gradient-to-r from-teal-50/50 via-white to-white">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-teal-700" />
              <CardTitle>Global Platform Coin Accrual Rule</CardTitle>
            </div>
            <Badge variant="teal">Super Admin Restricted</Badge>
          </div>
          <CardDescription>
            Defines the foundational coin emission rate for customer purchases across all verified HeyLane merchants
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-slate-700">Customers receive</span>
              <input
                type="number"
                value={conversionRate}
                onChange={(e) => setConversionRate(e.target.value)}
                className="w-16 px-2 py-1 bg-white border border-slate-300 rounded text-center font-mono font-bold text-brand-teal-700 focus:outline-none focus:ring-1 focus:ring-brand-teal-700"
              />
              <span className="font-medium text-slate-700">Universal Coins per ₹100 spent</span>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleSaveGlobalRule}
              className="text-brand-teal-700 border-brand-teal-700/40"
            >
              {saveSuccess ? 'Rule Saved!' : 'Apply Policy to Engine'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Rewards Catalog Table */}
      <Card>
        <CardHeader>
          <CardTitle>Global Reward Voucher Catalog</CardTitle>
          <CardDescription>Active rewards redeemable by customers using universal coin wallet</CardDescription>
        </CardHeader>
        <DataTable
          columns={columns}
          data={rewards}
          loading={loading}
          searchPlaceholder="Search reward titles or merchants..."
        />
      </Card>

      {/* Create Reward Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Add Catalog Reward Voucher"
        description="Publishes a new reward to the consumer app redemption store"
      >
        <form onSubmit={handleCreateReward} className="space-y-3">
          <Input
            label="Reward Title"
            required
            placeholder="e.g. Free Artisanal Cappuccino"
            value={newReward.title}
            onChange={(e) => setNewReward({ ...newReward, title: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Coins Cost"
              type="number"
              required
              placeholder="120"
              value={newReward.pointsRequired}
              onChange={(e) => setNewReward({ ...newReward, pointsRequired: e.target.value })}
            />
            <Select
              label="Reward Category"
              value={newReward.category}
              onChange={(e) => setNewReward({ ...newReward, category: e.target.value })}
              options={[
                { value: 'Food & Beverage', label: 'Food & Beverage' },
                { value: 'Retail Voucher', label: 'Retail Voucher' },
                { value: 'Service Discount', label: 'Service Discount' },
                { value: 'Special Experience', label: 'Special Experience' }
              ]}
            />
          </div>

          <Input
            label="Redemption Instructions / Terms"
            placeholder="Valid for dine-in only on weekdays"
            value={newReward.description}
            onChange={(e) => setNewReward({ ...newReward, description: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Publish Voucher
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
