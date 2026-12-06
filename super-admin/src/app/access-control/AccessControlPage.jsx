import React, { useEffect, useState } from 'react';
import { LeadPermissions } from '../leads/LeadPermissions';
import {
  ShieldCheck,
  Search,
  Users,
  LockKeyhole,
  RefreshCw,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { apiError } from '../../lib/api';
import { useAuth } from '../../store/authStore';
import { useControl } from '../../store/controlStore';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
export function AccessControlPage() {
  const { user, hasPermission, isSuperAdmin } = useAuth();
  const { refresh } = useControl();
  const [data, setData] = useState({ items: [], roles: [] });
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  async function load(value = query) {
    if (!isSuperAdmin) return;
    setLoading(true);
    try {
      setData(await adminService.getAccess(value));
      setError('');
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search), 300);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    if (!isSuperAdmin) { setLoading(false); return; }
    let active = true;
    setLoading(true);
    adminService
      .getAccess(query)
      .then((next) => {
        if (active) {
          setData(next);
          setError('');
        }
      })
      .catch((e) => {
        if (active) setError(apiError(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, isSuperAdmin]);
  async function save(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await adminService.updateAccess(selected.id, form);
      setNotice(
        'Access updated. Existing sessions for changed permissions have been revoked.'
      );
      setSelected(null);
      await load();
      refresh();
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
          <span className="eyebrow">ADMINISTRATION</span>
          <h1>Roles &amp; Permissions</h1>
          <p>Give the right people the right level of access.</p>
        </div>
        <Button variant="secondary" icon={RefreshCw} onClick={() => load()}>
          Refresh
        </Button>
      </div>
      {notice && (
        <div className="master-success" role="status">
          {notice}
        </div>
      )}
      {error && (
        <div className="master-error" role="alert">
          {error}
        </div>
      )}
      {hasPermission('access:manage') && <LeadPermissions />}
      {isSuperAdmin && <><div className="role-grid">
        {data.roles.map((role) => (
          <div className="role-card" key={role.id}>
            <span className="soft-icon">
              {role.id === 'SUPER_ADMIN' ? (
                <ShieldCheck size={22} />
              ) : role.id === 'SUPPORT' ? (
                <Users size={22} />
              ) : (
                <LockKeyhole size={22} />
              )}
            </span>
            <h3>{role.name}</h3>
            <p>{role.description}</p>
          </div>
        ))}
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Account permissions</h2>
            <p>
              {search
                ? 'Search results across platform accounts'
                : 'Super administrators and support accounts'}
            </p>
          </div>
          <label className="search-control">
            <Search size={18} />
            <input
              aria-label="Search accounts by name or email"
              placeholder="Find an account by name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
        <div className="table-scroll">
          <table className="master-table">
            <thead>
              <tr>
                <th>Account</th>
                <th>Platform role</th>
                <th>Status</th>
                <th>Access</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" className="empty-cell">
                    Loading accounts...
                  </td>
                </tr>
              ) : data.items.length ? (
                data.items.map((account) => (
                  <tr key={account.id}>
                    <td>
                      <div className="person-cell">
                        <span className="person-initial">
                          {account.name?.[0]}
                        </span>
                        <div>
                          <strong>
                            {account.name}
                            {account.id === user.id ? (
                              <span className="you-label">You</span>
                            ) : null}
                          </strong>
                          <span>{account.email || 'No email address'}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`status-label ${account.platformRole === 'SUPER_ADMIN' ? 'green' : 'neutral'}`}
                      >
                        {account.platformRole.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`status-label ${account.isActive ? 'green' : 'red'}`}
                      >
                        {account.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSelected(account);
                          setForm({
                            role: account.platformRole,
                            isActive: account.isActive,
                            reason: '',
                          });
                          setError('');
                        }}
                      >
                        Manage access
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="empty-cell">
                    No matching accounts. Search by name or email to find an
                    account.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <div className="info-note">
        <ShieldCheck size={18} />
        <p>
          Role changes are recorded in the audit trail. Your own administrator
          access and the last active super administrator are protected.
        </p>
      </div>
      </>}
      <Modal
        isOpen={!!selected}
        onClose={() => {
          if (!saving) setSelected(null);
        }}
        title="Manage account access"
        description={selected?.email || selected?.name}
      >
        <form onSubmit={save} className="form-stack">
          <Select
            label="Platform role"
            value={form.role || 'NONE'}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            {data.roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </Select>
          <Select
            label="Account status"
            value={form.isActive ? 'active' : 'suspended'}
            onChange={(e) =>
              setForm({ ...form, isActive: e.target.value === 'active' })
            }
          >
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </Select>
          <Input
            label="Reason for this change"
            placeholder="Explain why access is changing"
            minLength={5}
            maxLength={500}
            required
            value={form.reason || ''}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
          />
          {error && (
            <p className="text-red-700" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button
              variant="secondary"
              onClick={() => setSelected(null)}
              type="button"
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save access
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
