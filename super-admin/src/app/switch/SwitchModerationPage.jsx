import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { formatDate } from '../../lib/utils';
import { SwitchPreviewCard, resolveMediaUrl } from '../../components/switch/SwitchPreviewCard';

export const SwitchModerationPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [previewItem, setPreviewItem] = useState(null);
  const [rejectModalItem, setRejectModalItem] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadPending = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminService.getPendingSwitchItems();
      setItems(Array.isArray(res) ? res : res?.items || []);
    } catch (err) {
      setError(err?.response?.data?.error?.message || err?.message || 'Failed to load Switch moderation queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPending();
  }, []);

  const handleApprove = async (item) => {
    try {
      setBusyId(item.id);
      await adminService.approveSwitchItem(item.id);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      showToast(`Approved "${item.name}" — Switch story is now live.`);
    } catch (err) {
      setError(err?.response?.data?.error?.message || err?.message || 'Could not approve item');
    } finally {
      setBusyId('');
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectModalItem || !rejectReason.trim()) return;
    try {
      setBusyId(rejectModalItem.id);
      await adminService.rejectSwitchItem(rejectModalItem.id, rejectReason.trim());
      setItems((prev) => prev.filter((x) => x.id !== rejectModalItem.id));
      showToast(`Rejected "${rejectModalItem.name}".`);
      setRejectModalItem(null);
      setRejectReason('');
    } catch (err) {
      setError(err?.response?.data?.error?.message || err?.message || 'Could not reject item');
    } finally {
      setBusyId('');
    }
  };

  const handleToggleAutoApprove = async (business) => {
    const nextVal = !business.switchAutoApprove;
    try {
      setBusyId(`biz:${business.id}`);
      await adminService.toggleBusinessSwitchAutoApprove(business.id, nextVal);
      setItems((prev) =>
        prev.map((row) =>
          row.business?.id === business.id
            ? { ...row, business: { ...row.business, switchAutoApprove: nextVal } }
            : row
        )
      );
      showToast(
        nextVal
          ? `Auto-approve enabled for ${business.name}.`
          : `Auto-approve disabled for ${business.name}.`
      );
    } catch (err) {
      setError(err?.response?.data?.error?.message || err?.message || 'Failed to toggle auto-approve');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heylane-text-primary flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-heylane-teal" />
            <span>Switch Moderation Queue</span>
          </h1>
          <p className="text-xs text-heylane-text-secondary mt-0.5">
            Review product Switch comparisons submitted by businesses before they appear in the consumer app.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={loadPending} isLoading={loading}>
          Refresh Queue
        </Button>
      </div>

      {toast && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {toast}
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-700 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Pending Switch Stories ({items.length})</CardTitle>
          <CardDescription>
            Newest submissions first. Rejections require a short reason visible to the business admin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading pending Switch items...</div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <div className="text-sm font-bold text-slate-800">All caught up!</div>
              <p className="text-xs text-slate-500">There are no pending Switch comparisons awaiting moderation.</p>
            </div>
          ) : (
            <div className="divide-y divide-heylane-border">
              {items.map((item) => {
                const img = resolveMediaUrl(item.thumbUrl);
                const biz = item.business || {};
                const autoApprove = Boolean(biz.switchAutoApprove);
                return (
                  <div
                    key={item.id}
                    className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    {/* Product & Business Info */}
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      {img ? (
                        <img
                          src={img}
                          alt={item.name}
                          className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0">
                          SKU
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{item.name}</span>
                          <Badge variant="neutral">{biz.name}</Badge>
                          <Badge variant="info">{biz.vertical || 'GENERAL'}</Badge>
                          <span className="text-[11px] text-slate-400">
                            Submitted {formatDate(item.submittedAt)}
                          </span>
                        </div>

                        <div className="text-xs font-bold text-heylane-teal">{item.headline}</div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-[11px]">
                          <div className="rounded bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-700">
                            <span className="font-bold text-slate-500 uppercase text-[10px]">Today: </span>
                            {(item.cons || []).join(' · ')}
                          </div>
                          <div className="rounded bg-emerald-50/70 border border-emerald-200 px-2.5 py-1.5 text-emerald-950">
                            <span className="font-bold text-emerald-700 uppercase text-[10px]">Why Switch: </span>
                            {(item.pros || []).join(' · ')}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Row Actions + Auto-Approve Toggle */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoApprove}
                          disabled={busyId === `biz:${biz.id}`}
                          onChange={() => handleToggleAutoApprove(biz)}
                          className="accent-teal-700 cursor-pointer"
                        />
                        <span>Auto-approve</span>
                      </label>

                      <Button
                        variant="secondary"
                        size="sm"
                        icon={Eye}
                        onClick={() => setPreviewItem(item)}
                      >
                        Preview
                      </Button>

                      <Button
                        variant="primary"
                        size="sm"
                        icon={CheckCircle2}
                        isLoading={busyId === item.id}
                        onClick={() => handleApprove(item)}
                      >
                        Approve
                      </Button>

                      <Button
                        variant="danger"
                        size="sm"
                        icon={XCircle}
                        disabled={busyId === item.id}
                        onClick={() => {
                          setRejectModalItem(item);
                          setRejectReason('');
                        }}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Full Shopper Preview Modal */}
      <Modal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem ? `Preview: ${previewItem.name}` : 'Preview'}
        description={previewItem?.business?.name}
        maxWidth="max-w-xl"
      >
        <SwitchPreviewCard item={previewItem} />
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectModalItem)}
        onClose={() => setRejectModalItem(null)}
        title={`Reject "${rejectModalItem?.name || ''}"`}
        description="Provide a short reason that will be displayed to the business owner."
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            maxLength={300}
            placeholder="e.g. Claims need clearer ingredient specifics..."
            className="w-full rounded-lg border border-heylane-border p-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-heylane-teal-500/30"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setRejectModalItem(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={!rejectReason.trim()}
              isLoading={busyId === rejectModalItem?.id}
              onClick={handleConfirmReject}
            >
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
