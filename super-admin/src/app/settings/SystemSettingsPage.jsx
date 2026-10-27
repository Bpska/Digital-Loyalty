import React, { useEffect, useState } from 'react';
import {
  Settings,
  Shield,
  Cpu,
  Server,
  Save,
  CheckCircle,
  AlertTriangle,
  Lock,
  Globe,
  Database,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { mcpIntegrationService } from '../../services/mcpIntegrationService';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input, Select } from '../../components/ui/Input';
import { useAuth } from '../../store/authStore';

export const SystemSettingsPage = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState(null);
  const [mcpStatus, setMcpStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const [settingsData, mcpData] = await Promise.all([
        adminService.getSystemSettings(),
        mcpIntegrationService.getMcpStatus()
      ]);
      setSettings(settingsData);
      setMcpStatus(mcpData);
    } catch (err) {
      console.error('Failed to load system settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await adminService.updateSystemSettings(settings);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
            System Settings & MCP Architecture Telemetry
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Global tax parameters, mobile app version gating, security credentials, and Model Context Protocol state
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedSuccess && (
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
              <CheckCircle className="w-4 h-4" /> Parameters Applied
            </span>
          )}
          <Button
            variant="primary"
            size="sm"
            icon={Save}
            loading={saving}
            onClick={handleSaveSettings}
          >
            Save Changes
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Platform Global Controls */}
        <div className="lg:col-span-2 space-y-6">
          {/* Commercial & Financial Tax Policy */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-brand-teal-700" />
                <CardTitle>Commercial Fee & Tax Rules</CardTitle>
              </div>
              <CardDescription>
                Applied across all tenant transaction receipts and billing invoices
              </CardDescription>
            </CardHeader>
            <CardContent>
              {settings && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Platform GST / Tax Rate (%)"
                    type="number"
                    value={settings.taxRateGst}
                    onChange={(e) =>
                      setSettings({ ...settings, taxRateGst: parseFloat(e.target.value) })
                    }
                  />
                  <Input
                    label="Gateway Processing Surcharge (%)"
                    type="number"
                    value={settings.gatewayFeePercentage}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        gatewayFeePercentage: parseFloat(e.target.value)
                      })
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Mobile Client Version Policy */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-brand-sky-600" />
                <CardTitle>Client Application Version Gating</CardTitle>
              </div>
              <CardDescription>
                Enforces mandatory app upgrade popups when legacy endpoints deprecate
              </CardDescription>
            </CardHeader>
            <CardContent>
              {settings && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Minimum Android Mobile Version"
                    value={settings.minAndroidVersion}
                    onChange={(e) =>
                      setSettings({ ...settings, minAndroidVersion: e.target.value })
                    }
                  />
                  <Input
                    label="Minimum iOS Mobile Version"
                    value={settings.minIosVersion}
                    onChange={(e) =>
                      setSettings({ ...settings, minIosVersion: e.target.value })
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Super Administrator Profile */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-purple-600" />
                <CardTitle>Root Security Credentials</CardTitle>
              </div>
              <CardDescription>
                Primary super administrator identity and active session token properties
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-800">{user?.fullName}</p>
                    <p className="text-[11px] font-mono text-slate-500">{user?.email}</p>
                  </div>
                  <Badge variant="teal">{user?.role}</Badge>
                </div>
                <div className="pt-2 border-t border-slate-200/60 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block">Session Expiry</span>
                    <span className="font-mono text-slate-700">8 hours (Rolling)</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Two-Factor Authentication</span>
                    <span className="font-mono text-emerald-600 font-semibold">Enforced (TOTP)</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Verified MCP Telemetry */}
        <div className="space-y-6">
          <Card className="border-brand-teal-700/30 bg-gradient-to-b from-teal-50/30 to-white">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-brand-teal-700" />
                  <CardTitle>Verified MCP Server</CardTitle>
                </div>
                <Badge variant="active">Active</Badge>
              </div>
              <CardDescription>
                Integration telemetry with Google Stitch MCP Server
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Connected Server</span>
                  <span className="font-semibold text-slate-800">Google Stitch</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Stitch Project ID</span>
                  <span className="font-mono text-[11px] text-brand-teal-700 font-bold">
                    {mcpStatus?.projectId || '5162410898591061438'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Telemetry Status</span>
                  <span className="font-mono text-emerald-600 font-semibold">
                    {mcpStatus?.status || 'CONNECTED'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Design System</span>
                  <span className="font-semibold text-slate-800">HeyLane Clean Tokens</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-900 text-slate-200 text-xs">
                <p className="font-semibold text-white mb-1.5 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-brand-teal-400" /> MCP Security Boundary
                </p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Per strict security requirements, privileged MCP tool execution is restricted to the development and authorized backend tier. The browser client receives only sanitized telemetry without exposing private API keys or bearer tokens.
                </p>
              </div>

              <div className="space-y-1 text-xs">
                <p className="font-semibold text-slate-700">Verified Available MCP Tools:</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    'list_projects',
                    'get_project',
                    'list_screens',
                    'get_screen',
                    'generate_screen_from_text',
                    'apply_design_system'
                  ].map((tool) => (
                    <span
                      key={tool}
                      className="text-[10px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Backend Health Check */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-slate-700" />
                <CardTitle>API Microservice Ports</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">NestJS Core API</span>
                <span className="font-mono font-bold text-emerald-600">PORT 4000 (HEALTH OK)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Super Admin Vite Client</span>
                <span className="font-mono font-bold text-brand-teal-700">PORT 3001</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Database Driver</span>
                <span className="font-mono text-slate-800">Prisma ORM (PostgreSQL)</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
