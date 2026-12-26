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
  const [masterTerms, setMasterTerms] = useState('');
  const [savingTerms, setSavingTerms] = useState(false);
  const [termsSavedMsg, setTermsSavedMsg] = useState('');
  const [globalPointsPer100, setGlobalPointsPer100] = useState('10');
  const [savingRate, setSavingRate] = useState(false);
  const [rateSavedMsg, setRateSavedMsg] = useState('');
  const [form, setForm] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    description: '',
  });
  async function load() {
    try {
      const [data, settings] = await Promise.all([
        adminService.getLoyaltyCatalog(),
        adminService.getSettings().catch(() => ({})),
      ]);
      setItems(Array.isArray(data) ? data : data.items || []);
      if (settings && typeof settings.masterPassTerms === 'string') {
        setMasterTerms(settings.masterPassTerms);
      }
      if (settings && settings.globalPointsPer100 !== undefined) {
        setGlobalPointsPer100(String(settings.globalPointsPer100));
      }
      setError('');
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }
  async function saveGlobalPointsRate(e) {
    e.preventDefault();
    setSavingRate(true);
    setRateSavedMsg('');
    try {
      const numeric = Number(globalPointsPer100);
      if (!Number.isFinite(numeric) || numeric < 0 || numeric > 1000) {
        setError('Points per ₹100 spend must be between 0 and 1000.');
        return;
      }
      const current = await adminService.getSettings().catch(() => ({}));
      await adminService.updateSystemSettings({
        ...(current && typeof current === 'object' ? current : {}),
        globalPointsPer100: numeric,
      });
      setRateSavedMsg(`Global earn rate saved (${numeric} pts per ₹100 spend applied to all businesses).`);
      setError('');
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSavingRate(false);
    }
  }
  async function saveMasterTerms(e) {
    e.preventDefault();
    setSavingTerms(true);
    setTermsSavedMsg('');
    try {
      const current = await adminService.getSettings().catch(() => ({}));
      await adminService.updateSystemSettings({
        ...(current && typeof current === 'object' ? current : {}),
        masterPassTerms: masterTerms.trim(),
      });
      setTermsSavedMsg('Master Pass Terms & Conditions saved.');
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSavingTerms(false);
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
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Global Points Earned per ₹100 Spend</h2>
            <p>
              Platform-wide base point accumulation rate. Locked across all business panels — only editable from the Master Panel.
            </p>
          </div>
        </div>
        <form onSubmit={saveGlobalPointsRate} className="modal-form">
          <Input
            label="Points Earned per ₹100 Spend"
            type="number"
            step="0.1"
            min="0"
            max="1000"
            value={globalPointsPer100}
            onChange={(e) => setGlobalPointsPer100(e.target.value)}
            required
          />
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 12px' }}>
            Preview: A ₹1,000 customer bill earns{' '}
            <strong>{Math.round(Number(globalPointsPer100 || 0) * 10)} points</strong> across every business on HeyLane.
          </p>
          {rateSavedMsg && (
            <p style={{ color: '#047857', fontSize: 13, fontWeight: 600, marginBottom: 10 }}>
              {rateSavedMsg}
            </p>
          )}
          <Button type="submit" disabled={savingRate}>
            {savingRate ? 'Updating all businesses...' : 'Save Global Points Rate'}
          </Button>
        </form>
      </section>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Master Panel Pass Terms &amp; Conditions</h2>
            <p>Platform-wide rules displayed in the customer app Passes section alongside each business&apos;s own rules.</p>
          </div>
        </div>
        <form onSubmit={saveMasterTerms} className="modal-form">
          <label className="field-label" style={{ display: 'block', marginBottom: 8 }}>
            <span>Platform Pass &amp; Loyalty Rules</span>
            <textarea
              rows={4}
              maxLength={4000}
              style={{ width: '100%', marginTop: 6, padding: 10, borderRadius: 10, border: '1px solid #cbd5e1' }}
              value={masterTerms}
              onChange={(e) => setMasterTerms(e.target.value)}
              placeholder="Enter platform-wide pass & loyalty terms and conditions..."
            />
          </label>
          {termsSavedMsg && <p style={{ color: '#047857', fontWeight: 600 }}>{termsSavedMsg}</p>}
          <div className="form-actions">
            <Button type="submit" isLoading={savingTerms}>
              Save Master Terms
            </Button>
          </div>
        </form>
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
