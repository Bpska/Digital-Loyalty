import React, { useEffect, useState } from 'react';
import {
  Bot,
  Plus,
  Copy,
  ShieldCheck,
  KeyRound,
  RefreshCw,
  PlugZap,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { API_BASE_URL, apiError } from '../../lib/api';
import { useControl } from '../../store/controlStore';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
const scopes = [
  ['health:read', 'Service health', 'API, PostgreSQL and Redis readiness'],
  ['stats:read', 'Platform metrics', 'Business, account and sales totals'],
  [
    'businesses:read',
    'Business directory',
    'Registered businesses and subscription details',
  ],
  [
    'users:read',
    'Account directory',
    'Names, roles and status; excludes contact details',
  ],
  [
    'audit:read',
    'Audit metadata',
    'Event names and timestamps; excludes record payloads',
  ],
];
const date = (value) =>
  value ? new Date(value).toLocaleString() : 'Not used yet';
export function AgentsPage() {
  const { refresh: refreshOverview } = useControl();
  const [data, setData] = useState({ items: [], activity: [] });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [created, setCreated] = useState(null);
  const [revoke, setRevoke] = useState(null);
  const [reason, setReason] = useState('');
  const [form, setForm] = useState({
    name: '',
    scopes: ['health:read', 'stats:read'],
    expiresInDays: 30,
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [testing, setTesting] = useState(false);
  const endpoint = new URL(
    `${API_BASE_URL.replace(/\/$/, '')}/mcp`,
    window.location.origin
  ).href;
  async function load() {
    try {
      setData(await adminService.getAgents());
      setError('');
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 15000);
    return () => clearInterval(timer);
  }, []);
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice('Copied to clipboard.');
    } catch {
      setNotice(
        'Clipboard is unavailable. Select the value and copy it manually.'
      );
    }
  }
  async function create(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const next = await adminService.createAgent(form);
      setCreated(next);
      setCreateOpen(false);
      setForm({
        name: '',
        scopes: ['health:read', 'stats:read'],
        expiresInDays: 30,
      });
      await load();
      refreshOverview();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setSaving(false);
    }
  }
  async function revokeKey(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await adminService.revokeAgent(revoke.id, reason);
      setRevoke(null);
      setReason('');
      setNotice('Agent access revoked. Future requests will be rejected.');
      await load();
      refreshOverview();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setSaving(false);
    }
  }
  async function test() {
    setTesting(true);
    try {
      const send = async (method, params, id) => {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json, text/event-stream',
            Authorization: `Bearer ${created.token}`,
          },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id,
            method,
            ...(params ? { params } : {}),
          }),
          signal: AbortSignal.timeout(20000),
        });
        const body = await response.json();
        if (!response.ok || body.error)
          throw new Error(body.error?.message || 'Connection check failed');
        return body.result;
      };
      await send(
        'initialize',
        {
          protocolVersion: '2025-11-25',
          capabilities: {},
          clientInfo: {
            name: 'heylane-panel-connection-test',
            version: '1.0.0',
          },
        },
        1
      );
      const list = await send('tools/list', {}, 2);
      setNotice(
        `MCP connection verified. ${list.tools.length} permitted tools are available.`
      );
      await load();
      refreshOverview();
    } catch (e) {
      setError(e.message);
    } finally {
      setTesting(false);
    }
  }
  const config = JSON.stringify(
    {
      mcpServers: {
        heylane: {
          command: 'node',
          args: [
            import.meta.env.VITE_MCP_BRIDGE_PATH ||
              'E:/HeyLane_System/tools/heylane-mcp.cjs',
          ],
          env: {
            HEYLANE_MCP_URL: endpoint,
            HEYLANE_MCP_TOKEN: '<paste-your-agent-credential-here>',
          },
        },
      },
    },
    null,
    2
  );
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">CONTROLLED AI ACCESS</span>
          <h1>AI agents & MCP</h1>
          <p>
            Connect an agent to live HeyLane data with explicit permissions.
          </p>
        </div>
        <div className="heading-actions">
          <Button variant="secondary" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
          <Button
            icon={Plus}
            onClick={() => {
              setCreateOpen(true);
              setError('');
            }}
          >
            Connect an agent
          </Button>
        </div>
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
      <div className="agent-intro">
        <div className="agent-emblem">
          <Bot size={32} />
        </div>
        <div>
          <h2>Your data. Your permissions.</h2>
          <p>
            Choose the data an agent can read. Every connection has an expiry
            date, a revocable credential, and an activity trail.
          </p>
          <span className="status-label green">
            <ShieldCheck size={13} />
            Read-only tool access
          </span>
        </div>
      </div>
      {created && (
        <section className="panel credential-panel">
          <div className="panel-heading">
            <div>
              <h2>Save your agent credential</h2>
              <p>
                This credential is shown only now. Store it in your agent's
                environment.
              </p>
            </div>
            <KeyRound size={22} />
          </div>
          <div className="panel-body">
            <label htmlFor="created-agent-token">Credential</label>
            <div className="copy-field">
              <input
                id="created-agent-token"
                type="password"
                readOnly
                value={created.token}
              />
              <Button
                variant="secondary"
                icon={Copy}
                onClick={() => copy(created.token)}
              >
                Copy credential
              </Button>
            </div>
            <div className="heading-actions">
              <Button icon={PlugZap} isLoading={testing} onClick={test}>
                Test MCP connection
              </Button>
              <Button variant="ghost" onClick={() => setCreated(null)}>
                I've saved it
              </Button>
            </div>
          </div>
        </section>
      )}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Agent connections</h2>
            <p>
              Active credentials are ready for use; activity confirms when an
              agent has connected.
            </p>
          </div>
          <span className="count-badge">
            {data.items.filter((a) => a.status === 'active').length} active
          </span>
        </div>
        <div className="table-scroll">
          <table className="master-table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Permissions</th>
                <th>Status</th>
                <th>Last activity</th>
                <th>Expires</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="empty-cell">
                    Loading connections...
                  </td>
                </tr>
              ) : data.items.length ? (
                data.items.map((agent) => (
                  <tr key={agent.id}>
                    <td>
                      <div className="person-cell">
                        <span className="soft-icon">
                          <Bot size={19} />
                        </span>
                        <strong>{agent.name}</strong>
                      </div>
                    </td>
                    <td>
                      <div className="scope-tags">
                        {agent.scopes.map((scope) => (
                          <span key={scope}>{scope}</span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`status-label ${agent.status === 'active' ? 'green' : 'neutral'}`}
                      >
                        {agent.status}
                      </span>
                    </td>
                    <td>{date(agent.lastUsedAt)}</td>
                    <td>{new Date(agent.expiresAt).toLocaleDateString()}</td>
                    <td>
                      {agent.status === 'active' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setRevoke(agent);
                            setError('');
                          }}
                        >
                          Revoke
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="empty-cell">
                    <Bot size={30} />
                    <strong>No agents connected yet</strong>
                    <span>
                      Create a credential to connect your MCP-compatible agent.
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <div className="two-column-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Connection setup</h2>
              <p>Use the stdio bridge with an MCP-compatible client.</p>
            </div>
            <PlugZap size={21} />
          </div>
          <div className="panel-body">
            <label>HTTP endpoint</label>
            <div className="endpoint-field">
              <code>{endpoint}</code>
              <button
                className="icon-action"
                title="Copy endpoint"
                onClick={() => copy(endpoint)}
              >
                <Copy size={17} />
              </button>
            </div>
            <p className="body-note">
              The client must send the credential as a Bearer token. For a local
              agent, use this configuration and replace the credential
              placeholder.
            </p>
            <pre className="config-code">{config}</pre>
            <Button
              variant="secondary"
              icon={Copy}
              onClick={() => copy(config)}
            >
              Copy configuration
            </Button>
            <p className="body-note">
              The bridge requires Node.js 22 or later. Update the bridge path if
              your checkout is in another folder. Remote connections require
              HTTPS.
            </p>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Recent agent activity</h2>
              <p>Backend-confirmed connection and tool events.</p>
            </div>
            <Clock size={21} />
          </div>
          <div className="activity-list">
            {data.activity.length ? (
              data.activity.map((event) => (
                <div className="activity-row" key={event.id}>
                  <span
                    className={`activity-icon ${event.success ? '' : 'failed'}`}
                  >
                    <CheckCircle2 size={17} />
                  </span>
                  <div>
                    <strong>
                      {data.items.find((a) => a.id === event.agentId)?.name ||
                        'Agent'}
                    </strong>
                    <p>
                      {event.tool || event.method}{' '}
                      {event.success ? 'completed' : 'denied or failed'}
                    </p>
                    <span>{date(event.createdAt)}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-cell">
                <Clock size={30} />
                <span>Activity appears after an MCP client connects.</span>
              </div>
            )}
          </div>
        </section>
      </div>
      <Modal
        isOpen={createOpen}
        onClose={() => {
          if (!saving) setCreateOpen(false);
        }}
        title="Connect an AI agent"
        description="Create a credential with only the permissions this agent needs."
      >
        <form onSubmit={create} className="form-stack">
          <Input
            label="Agent name"
            placeholder="e.g. Operations assistant"
            required
            minLength={2}
            maxLength={80}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Select
            label="Credential lifetime"
            value={form.expiresInDays}
            onChange={(e) =>
              setForm({ ...form, expiresInDays: Number(e.target.value) })
            }
          >
            <option value="7">7 days</option>
            <option value="30">30 days</option>
            <option value="90">90 days</option>
          </Select>
          <fieldset>
            <legend>Allowed tools</legend>
            <div className="scope-options">
              {scopes.map(([id, label, description]) => (
                <label key={id}>
                  <input
                    type="checkbox"
                    checked={form.scopes.includes(id)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        scopes: e.target.checked
                          ? [...form.scopes, id]
                          : form.scopes.filter((scope) => scope !== id),
                      })
                    }
                  />
                  <span>
                    <strong>{label}</strong>
                    <small>{description}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {error && (
            <p className="text-red-700" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button
              variant="secondary"
              type="button"
              onClick={() => setCreateOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={saving}
              disabled={!form.scopes.length}
            >
              Create credential
            </Button>
          </div>
        </form>
      </Modal>
      <Modal
        isOpen={!!revoke}
        onClose={() => {
          if (!saving) setRevoke(null);
        }}
        title={`Revoke ${revoke?.name || 'agent'} access`}
        description="The agent will no longer be able to call HeyLane tools."
      >
        <form onSubmit={revokeKey} className="form-stack">
          <Input
            label="Reason"
            minLength={5}
            maxLength={500}
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRevoke(null)}
            >
              Cancel
            </Button>
            <Button variant="danger" type="submit" isLoading={saving}>
              Revoke access
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
