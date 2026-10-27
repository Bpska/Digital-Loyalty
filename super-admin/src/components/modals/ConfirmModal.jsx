import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Elevated Action',
  description = 'This operation alters tenant operational state. Please provide an administrative reason.',
  confirmLabel = 'Confirm Action',
  variant = 'danger',
  isLoading = false,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const handleConfirm = () => {
    if (!reason.trim()) {
      setError('A justification reason is required for administrative audit compliance.');
      return;
    }
    setError('');
    onConfirm(reason);
  };

  const handleClose = () => {
    setReason('');
    setError('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} description={description}>
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800 leading-relaxed">
            All elevated administrative actions are permanently logged in the HeyLane immutable audit
            trail with your admin identity, timestamp, and IP address.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-heylane-text-primary mb-1">
            Reason for Action (Required for Audit Trail)
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. Non-payment of subscription dues / Merchant requested upgrade..."
            className="w-full rounded-md border border-slate-300 p-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-heylane-teal-700 focus:outline-none focus:ring-1 focus:ring-heylane-teal-700"
          />
          {error && <p className="mt-1 text-xs text-red-600 font-medium">{error}</p>}
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
          <Button variant="secondary" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            variant={variant === 'danger' ? 'danger' : 'primary'}
            onClick={handleConfirm}
            isLoading={isLoading}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
