import React, { useEffect, useState } from 'react';
import { Settings2, RefreshCw, Database, Server, Save } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { apiError, API_BASE_URL } from '../../lib/api';
import { useControl } from '../../store/controlStore';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
export function SystemSettingsPage() {
  const { overview, refresh } = useControl();
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  async function load() {
    try {
      setSettings(await adminService.getSystemSettings());
      setError('');
    } catch (e) {
      setError(apiError(e));
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function save(event) {
    event.preventDefault();
    setSaving(true);
    try {
      setSettings(await adminService.updateSystemSettings(settings));
      setNotice('Workspace information saved to the backend.');
      setError('');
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
          <span className="eyebrow">PLATFORM CONFIGURATION</span>
          <h1>System settings</h1>
          <p>Workspace information and live service diagnostics.</p>
        </div>
        <Button
          variant="secondary"
          icon={RefreshCw}
          onClick={() => {
            load();
            refresh();
          }}
        >
          Refresh
        </Button>
      </div>
      {error && (
        <div className="master-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="master-success" role="status">
          {notice}
        </div>
      )}
      <div className="two-column-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Workspace information</h2>
              <p>Contact details for platform operators.</p>
            </div>
            <Settings2 size={22} />
          </div>
          <form className="panel-body form-stack" onSubmit={save}>
            {settings ? (
              <>
                <Input
                  label="Workspace name"
                  value={settings.workspaceName || ''}
                  maxLength={100}
                  placeholder="HeyLane"
                  onChange={(e) =>
                    setSettings({ ...settings, workspaceName: e.target.value })
                  }
                />
                <Input
                  label="Support email"
                  type="email"
                  value={settings.supportEmail || ''}
                  maxLength={200}
                  placeholder="Support contact email"
                  onChange={(e) =>
                    setSettings({ ...settings, supportEmail: e.target.value })
                  }
                />
                <Input
                  label="Operator note"
                  value={settings.operatorNote || ''}
                  maxLength={500}
                  placeholder="Information for platform operators"
                  onChange={(e) =>
                    setSettings({ ...settings, operatorNote: e.target.value })
                  }
                />
                <div>
                  <Button type="submit" icon={Save} isLoading={saving}>
                    Save information
                  </Button>
                </div>
              </>
            ) : (
              <p>Loading workspace information...</p>
            )}
          </form>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Connection details</h2>
              <p>Live backend and infrastructure readiness.</p>
            </div>
            <Server size={22} />
          </div>
          <div className="panel-body health-list">
            <div className="settings-detail">
              <span>API path</span>
              <code>{API_BASE_URL}</code>
            </div>
            <div className="settings-detail">
              <span>Last checked</span>
              <strong>
                {overview
                  ? new Date(overview.checkedAt).toLocaleString()
                  : 'Checking...'}
              </strong>
            </div>
            <div className="settings-detail">
              <span>Process uptime</span>
              <strong>
                {overview
                  ? `${Math.floor(overview.uptimeSeconds / 60)} minutes`
                  : '?'}
              </strong>
            </div>
            {Object.entries(overview?.health.dependencies || {}).map(
              ([key, value]) => (
                <div className="settings-detail" key={key}>
                  <span>{key}</span>
                  <span
                    className={`status-label ${value.status === 'ok' ? 'green' : 'red'}`}
                  >
                    {value.status === 'ok'
                      ? `Ready ? ${value.latencyMs} ms`
                      : 'Unavailable'}
                  </span>
                </div>
              )
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
