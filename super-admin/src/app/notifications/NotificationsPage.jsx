import React, { useEffect, useState } from 'react';
import {
  Bell,
  Send,
  MessageSquare,
  Smartphone,
  Users,
  CheckCircle,
  AlertTriangle,
  Clock,
  Radio
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { DataTable } from '../../components/tables/DataTable';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input, Select } from '../../components/ui/Input';
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { formatDate } from '../../lib/utils';

export const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const [form, setForm] = useState({
    title: '',
    message: '',
    targetAudience: 'ALL_CUSTOMERS',
    channel: 'PUSH_NOTIFICATION'
  });

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const data = await adminService.getNotificationLogs();
      setNotifications(data || []);
    } catch (err) {
      console.error('Failed to load notification logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendNotification = async () => {
    try {
      setSending(true);
      await adminService.sendBroadcastNotification(form);
      setConfirmModalOpen(false);
      setForm({
        title: '',
        message: '',
        targetAudience: 'ALL_CUSTOMERS',
        channel: 'PUSH_NOTIFICATION'
      });
      loadNotifications();
    } catch (err) {
      console.error('Failed to dispatch broadcast:', err);
    } finally {
      setSending(false);
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Notification Subject & Content',
      sortable: true,
      render: (val, row) => (
        <div>
          <p className="font-semibold text-xs text-slate-900">{val}</p>
          <p className="text-[11px] text-slate-500 line-clamp-1">{row.message}</p>
        </div>
      )
    },
    {
      key: 'targetAudience',
      label: 'Audience Cohort',
      sortable: true,
      render: (val) => (
        <span className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
          {val}
        </span>
      )
    },
    {
      key: 'channel',
      label: 'Delivery Channel',
      render: (val) => (
        <span className="text-xs text-slate-600 flex items-center gap-1">
          <Smartphone className="w-3.5 h-3.5 text-slate-400" />
          {val}
        </span>
      )
    },
    {
      key: 'status',
      label: 'Dispatch State',
      sortable: true,
      render: (val) => (
        <Badge variant={val === 'SENT' ? 'active' : 'pending'}>
          {val}
        </Badge>
      )
    },
    {
      key: 'recipientCount',
      label: 'Reach',
      sortable: true,
      render: (val) => (
        <span className="font-mono text-xs font-semibold text-slate-800">
          {val ? val.toLocaleString() : '---'} devices
        </span>
      )
    },
    {
      key: 'sentAt',
      label: 'Dispatched At',
      sortable: true,
      render: (val) => (
        <span className="text-xs font-mono text-slate-500">{formatDate(val)}</span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
            Broadcast & Push Notification Center
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Deliver urgent system announcements, seasonal promotional campaigns, and maintenance alerts
          </p>
        </div>
      </div>

      {/* Broadcast Composer */}
      <Card className="border-brand-teal-700/30">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-brand-teal-700" />
            <CardTitle>Compose Network Announcement</CardTitle>
          </div>
          <CardDescription>
            High-impact messages are dispatched through Google Firebase Cloud Messaging (FCM) & SMS Gateway
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setConfirmModalOpen(true);
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Target Recipient Audience"
                value={form.targetAudience}
                onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                options={[
                  { value: 'ALL_CUSTOMERS', label: 'All Consumer App Users (Bhubaneswar & Cuttack)' },
                  { value: 'ALL_BUSINESSES', label: 'All Registered Merchants / POS Terminals' },
                  { value: 'ALL_DRIVERS', label: 'All Driver & Delivery Fleet Partners' },
                  { value: 'SYSTEM_WIDE', label: 'System-Wide Emergency (All Registered Accounts)' }
                ]}
              />

              <Select
                label="Dispatch Protocol"
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value })}
                options={[
                  { value: 'PUSH_NOTIFICATION', label: 'Push Notification (FCM / APNs)' },
                  { value: 'IN_APP_POPUP', label: 'In-App Modal Banner' },
                  { value: 'SMS_OTP_GATEWAY', label: 'Transactional SMS (Priority 1)' }
                ]}
              />
            </div>

            <Input
              label="Notification Headline / Subject"
              required
              placeholder="e.g. 50 Extra Universal Coins on all Dining check-ins this weekend!"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Body Content Message
              </label>
              <textarea
                required
                rows={3}
                placeholder="Enter detailed message text to be delivered to user lockscreens..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-teal-700/20 focus:border-brand-teal-700"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                Broadcasts cannot be undone once dispatched to the delivery queues.
              </p>
              <Button variant="primary" type="submit" icon={Send} disabled={!form.title || !form.message}>
                Review & Dispatch
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Delivery Logs */}
      <Card>
        <CardHeader>
          <CardTitle>Historical Broadcast Dispatches</CardTitle>
          <CardDescription>Audit records of previously broadcasted messages</CardDescription>
        </CardHeader>
        <DataTable
          columns={columns}
          data={notifications}
          loading={loading}
          searchPlaceholder="Search message history..."
        />
      </Card>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleSendNotification}
        title="Confirm Mass Broadcast Dispatch"
        description={`You are about to dispatch this announcement to "${form.targetAudience}". This message will ping user devices across the selected channel.`}
        confirmText="Confirm & Send Now"
        variant="primary"
        requireReason={false}
      />
    </div>
  );
};
