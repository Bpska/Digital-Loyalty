import React, { useEffect, useState } from 'react';
import {
  Bell,
  Send,
  Users,
  Building2,
  User,
  Globe,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input, Select } from '../../components/ui/Input';
import { formatDate } from '../../lib/utils';

const TARGET_OPTIONS = [
  { value: 'all', label: 'All Customers', icon: Globe },
  { value: 'business', label: 'Business Customers', icon: Building2 },
  { value: 'user', label: 'Single User', icon: User },
];

const TYPE_OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'offer', label: 'Offer' },
  { value: 'reward', label: 'Reward' },
  { value: 'visit', label: 'Visit' },
];

export const NotificationsPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [businesses, setBusinesses] = useState([]);
  const [sendResult, setSendResult] = useState(null);

  const [form, setForm] = useState({
    targetType: 'all',
    targetValue: '',
    title: '',
    body: '',
    notificationType: 'system',
    image: '',
  });

  useEffect(() => {
    fetchHistory();
    fetchBusinesses();
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [page]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await adminService.getNotificationHistory({ page, limit: 10 });
      setHistory(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error('Failed to load notification history:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBusinesses = async () => {
    try {
      const res = await adminService.getBusinessList();
      setBusinesses(res.items || []);
    } catch (err) {
      console.error('Failed to load businesses:', err);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return;
    if (form.targetType === 'business' && !form.targetValue) return;
    if (form.targetType === 'user' && !form.targetValue.trim()) return;

    try {
      setSending(true);
      setSendResult(null);
      const res = await adminService.sendNotification({
        targetType: form.targetType,
        targetValue: form.targetType === 'all' ? 'all' : form.targetValue,
        title: form.title,
        body: form.body,
        notificationType: form.notificationType,
        ...(form.image ? { image: form.image } : {}),
      });
      setSendResult({
        success: true,
        recipientCount: res.recipientCount,
        successCount: res.successCount,
        failureCount: res.failureCount,
      });
      setForm({ targetType: 'all', targetValue: '', title: '', body: '', notificationType: 'system', image: '' });
      const imageInput = document.getElementById('notification-image');
      if (imageInput) imageInput.value = '';
      fetchHistory();
    } catch (err) {
      setSendResult({ success: false, error: err?.response?.data?.message || err.message });
    } finally {
      setSending(false);
    }
  };

  const totalPages = Math.ceil(total / 10);

  return (
    <main className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-heylane-primary/10 rounded-xl">
          <Bell className="w-6 h-6 text-heylane-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Push Notifications</h1>
          <p className="text-sm text-slate-500">Send push notifications to customers via Firebase Cloud Messaging</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Send Notification Form */}
        <div className="xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="w-4 h-4" />
                Send Notification
              </CardTitle>
              <CardDescription>Compose and send a push notification</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSend} className="space-y-4">
                {/* Target Type */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Target Audience</label>
                  <div className="grid grid-cols-3 gap-2">
                    {TARGET_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = form.targetType === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setForm({ ...form, targetType: opt.value, targetValue: '' })}
                          className={`flex flex-col items-center gap-1 p-3 rounded-lg border text-xs font-medium transition-all ${
                            active
                              ? 'border-heylane-primary bg-heylane-primary/5 text-heylane-primary'
                              : 'border-slate-200 text-slate-500 hover:border-slate-300'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Business Selector */}
                {form.targetType === 'business' && (
                  <Select
                    label="Select Business"
                    value={form.targetValue}
                    onChange={(e) => setForm({ ...form, targetValue: e.target.value })}
                    required
                  >
                    <option value="">Choose a business...</option>
                    {businesses.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </Select>
                )}

                {/* User ID Input */}
                {form.targetType === 'user' && (
                  <Input
                    label="User ID"
                    placeholder="Enter user UUID"
                    value={form.targetValue}
                    onChange={(e) => setForm({ ...form, targetValue: e.target.value })}
                    required
                  />
                )}

                {/* Notification Type */}
                <Select
                  label="Notification Type"
                  value={form.notificationType}
                  onChange={(e) => setForm({ ...form, notificationType: e.target.value })}
                >
                  {TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </Select>

                {/* Title */}
                <Input
                  label="Title"
                  placeholder="Notification title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  maxLength={100}
                />

                {/* Body */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Message Body</label>
                  <textarea
                    rows={3}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-heylane-primary/20 focus:border-heylane-primary resize-none"
                    placeholder="Write your notification message..."
                    value={form.body}
                    onChange={(e) => setForm({ ...form, body: e.target.value })}
                    required
                    maxLength={500}
                  />
                  <p className="mt-1 text-xs text-slate-400">{form.body.length}/500</p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="notification-image" className="block text-sm font-medium text-slate-700">Notification image (optional)</label>
                  <input id="notification-image" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm" disabled={sending} onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
                      setSendResult({ success: false, error: 'Choose a JPEG, PNG or WebP image under 5 MB.' });
                      event.target.value = '';
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => setForm(current => ({ ...current, image: String(reader.result) }));
                    reader.onerror = () => setSendResult({ success: false, error: 'Could not read the image. Please try again.' });
                    reader.readAsDataURL(file);
                  }} />
                  {form.image && <div className="relative overflow-hidden rounded-xl border border-slate-200">
                    <img src={form.image} alt="Notification preview" className="max-h-56 w-full object-cover" />
                    <button type="button" className="absolute right-2 top-2 rounded-full bg-white px-3 py-1 text-sm shadow" onClick={() => {
                      setForm(current => ({ ...current, image: '' }));
                      const input = document.getElementById('notification-image');
                      if (input) input.value = '';
                    }}>Remove</button>
                  </div>}
                  <p className="text-xs text-slate-400">Shown in the customer notification inbox. Up to 5 MB.</p>
                </div>

                {/* Send Result */}
                {sendResult && (
                  <div className={`p-3 rounded-lg text-sm ${
                    sendResult.success
                      ? 'bg-green-50 text-green-700 border border-green-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}>
                    {sendResult.success ? (
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        <span>
                          Sent to {sendResult.recipientCount} device{sendResult.recipientCount !== 1 ? 's' : ''}
                          {sendResult.failureCount > 0 && ` (${sendResult.failureCount} failed)`}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <XCircle className="w-4 h-4" />
                        <span>{sendResult.error}</span>
                      </div>
                    )}
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={sending}>
                  {sending ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Send className="w-4 h-4" />
                      Send Notification
                    </span>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Notification History */}
        <div className="xl:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Notification History
              </CardTitle>
              <CardDescription>{total} notification{total !== 1 ? 's' : ''} sent</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 bg-slate-100 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : history.length === 0 ? (
                <div className="text-center py-12">
                  <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm text-slate-500">No notifications sent yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map((item) => (
                    <div key={item.id} className="p-4 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-semibold text-slate-900 truncate">{item.title}</h4>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{item.body}</p>
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <Badge variant={item.targetType === 'all' ? 'info' : item.targetType === 'business' ? 'warning' : 'default'}>
                              {item.targetType === 'all' ? 'All Users' : item.targetType === 'business' ? 'Business' : 'User'}
                            </Badge>
                            <Badge variant="default">{item.notificationType}</Badge>
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {item.recipientCount} recipient{item.recipientCount !== 1 ? 's' : ''}
                            </span>
                            {item.successCount > 0 && (
                              <span className="text-xs text-green-600 flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" />
                                {item.successCount}
                              </span>
                            )}
                            {item.failureCount > 0 && (
                              <span className="text-xs text-red-500 flex items-center gap-1">
                                <XCircle className="w-3 h-3" />
                                {item.failureCount}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-xs text-slate-400 whitespace-nowrap">
                          {formatDate(item.sentAt)}
                        </span>
                      </div>
                    </div>
                  ))}

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage(page - 1)}
                      >
                        Previous
                      </Button>
                      <span className="text-xs text-slate-500">
                        Page {page} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= totalPages}
                        onClick={() => setPage(page + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
};
