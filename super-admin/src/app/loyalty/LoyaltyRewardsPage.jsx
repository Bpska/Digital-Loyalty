import React, { useEffect, useState } from 'react';
import { Gift, Plus, RefreshCw } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { apiError } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
export function LoyaltyRewardsPage() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    description: '',
  });
  async function load() {
    try {
      const data = await adminService.getLoyaltyCatalog();
      setItems(Array.isArray(data) ? data : data.items || []);
      setError('');
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function create(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await adminService.createReward(form);
      setOpen(false);
      await load();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">PLATFORM INCENTIVES</span>
          <h1>Loyalty & rewards</h1>
          <p>
            Manage the platform coupon catalog. Business loyalty programs are
            managed by their owners.
          </p>
        </div>
        <div className="heading-actions">
          <Button variant="secondary" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
          <Button icon={Plus} onClick={() => setOpen(true)}>
            Create coupon
          </Button>
        </div>
      </div>
      {error && (
        <div className="master-error" role="alert">
          {error}
        </div>
      )}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Platform coupons</h2>
            <p>Saved coupon rules from the backend.</p>
          </div>
          <Gift size={22} />
        </div>
        <div className="table-scroll">
          <table className="master-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Description</th>
                <th>Discount</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {items.length ? (
                items.map((item, i) => (
                  <tr key={item.id || i}>
                    <td>
                      <strong>{item.code}</strong>
                    </td>
                    <td>{item.description || 'No description'}</td>
                    <td>
                      {item.discountValue}
                      {['PERCENT', 'PERCENTAGE'].includes(item.discountType)
                        ? '%'
                        : ' INR'}
                    </td>
                    <td>
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString()
                        : '?'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="empty-cell">
                    {loading
                      ? 'Loading coupons...'
                      : 'No platform coupons yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <Modal
        isOpen={open}
        onClose={() => {
          if (!saving) setOpen(false);
        }}
        title="Create platform coupon"
      >
        <form onSubmit={create} className="form-stack">
          <Input
            label="Coupon code"
            required
            maxLength={40}
            pattern="[A-Z0-9_-]+"
            value={form.code}
            onChange={(e) =>
              setForm({ ...form, code: e.target.value.toUpperCase() })
            }
          />
          <Select
            label="Discount type"
            value={form.discountType}
            onChange={(e) => setForm({ ...form, discountType: e.target.value })}
          >
            <option value="PERCENTAGE">Percentage</option>
            <option value="FIXED">Fixed amount</option>
          </Select>
          <Input
            label="Discount value"
            type="number"
            min="0.01"
            max={form.discountType === 'PERCENTAGE' ? 100 : 100000}
            step="0.01"
            required
            value={form.discountValue}
            onChange={(e) =>
              setForm({ ...form, discountValue: Number(e.target.value) })
            }
          />
          <Input
            label="Description"
            maxLength={300}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          {error && (
            <p className="text-red-700" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save coupon
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
