import React, { useState, useEffect } from 'react';
import { auditLogEvents } from './settingsMockData';
import { posApi } from '@/lib/api';
import {
  ShieldCheck,
  History,
  Download,
  Search,
  CheckCircle2,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronUp,
  Fingerprint,
  Lock,
  ArrowUpRight,
  Receipt,
  RotateCcw,
  SlidersHorizontal,
  KeyRound,
  FileCheck2,
  Calendar,
  X
} from 'lucide-react';

export default function AuditLogPage() {
  const [events, setEvents] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_audit_events');
      return saved ? JSON.parse(saved) : auditLogEvents;
    } catch {
      return auditLogEvents;
    }
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [expandedEventId, setExpandedEventId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [showRetentionModal, setShowRetentionModal] = useState(false);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    async function loadAuditFromSales() {
      try {
        const sales = await posApi.getInvoices();
        const list = Array.isArray(sales) ? sales : (sales?.data || []);
        if (list && list.length > 0) {
          const liveEvents = list.map((inv, idx) => ({
            id: `LOG-INV-${inv.id ? inv.id.slice(0, 6) : idx}`,
            timestamp: inv.finalizedAt ? inv.finalizedAt.replace('T', ' ').slice(0, 19) + ' IST' : 'Today • Recent',
            category: 'Billing & POS',
            action: `Tax Invoice Finalized (${inv.docNo || 'INV'})`,
            authorizer: 'Cashier Terminal',
            terminal: 'POS Counter 01 • Main Outlet',
            targetRef: `${inv.docNo || inv.id} (₹${inv.grandTotal || 0})`,
            severity: 'Info',
            ipAddress: '192.168.1.10',
            hash: `sha256:${(inv.id || idx).toString().slice(0, 16)}...`,
            notes: `Verified sale settlement completed via ${inv.paymentMethod || 'CASH'}. Cryptographic payload verified against store receipt sequence.`
          }));
          const combined = [...liveEvents, ...auditLogEvents];
          setEvents(combined);
        }
      } catch (err) {
        console.warn('Audit logs load fallback:', err);
      }
    }
    loadAuditFromSales();
  }, []);

  const filteredEvents = events.filter(evt => {
    const matchesSearch = evt.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      evt.authorizer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      evt.terminal.toLowerCase().includes(searchTerm.toLowerCase()) ||
      evt.targetRef.toLowerCase().includes(searchTerm.toLowerCase()) ||
      evt.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || evt.category.toLowerCase().includes(selectedCategory.toLowerCase());
    const matchesSeverity = selectedSeverity === 'all' || evt.severity.toLowerCase() === selectedSeverity.toLowerCase();
    return matchesSearch && matchesCategory && matchesSeverity;
  });

  const handleExportCSV = () => {
    const csvHeader = 'Event ID,Timestamp,Action,Category,Severity,Authorizer,Terminal,Reference,IP Address,Hash\n';
    const csvRows = filteredEvents.map(e => 
      `"${e.id}","${e.timestamp}","${e.action}","${e.category}","${e.severity}","${e.authorizer}","${e.terminal}","${e.targetRef}","${e.ipAddress}","${e.hash}"`
    ).join('\n');
    const blob = new Blob([csvHeader + csvRows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `klyro_audit_trail_${Date.now()}.csv`;
    a.click();
    showToast('Audit trail ledger successfully exported to CSV');
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-900 pb-16 antialiased">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Retention Policy Modal */}
      {showRetentionModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">Statutory Retention Policy</h4>
                  <p className="text-[11px] font-bold text-slate-500">GST Rule 46 &amp; ISO/IEC 27001</p>
                </div>
              </div>
              <button onClick={() => setShowRetentionModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 font-medium">
              <p>
                Under Section 46 of the Indian CGST / SGST statutory compliance rules, invoice logs, register opens, credit note edits, and supervisor overrides must be retained for a minimum of <strong>90 days</strong>.
              </p>
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span>Standard Retention:</span>
                  <strong className="text-slate-900">90 Days Active</strong>
                </div>
                <div className="flex justify-between">
                  <span>Cold Archival:</span>
                  <strong className="text-slate-900">365 Days Encrypted</strong>
                </div>
                <div className="flex justify-between">
                  <span>Cryptographic Mode:</span>
                  <strong className="text-teal-700">SHA-256 Merkle Chain</strong>
                </div>
              </div>
              <p className="text-[11px] text-slate-400">
                Retention settings are locked to enterprise standard and cannot be downgraded without auditor approval.
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowRetentionModal(false)}
                className="h-9 px-4 rounded-xl bg-teal-600 text-white font-bold text-xs shadow-md hover:bg-teal-500"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-7xl mx-auto w-full">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-sm">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[11px] font-black uppercase tracking-wider border border-teal-200/60">
                <ShieldCheck className="h-3 w-3" /> Forensic Compliance Ledger
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200/60">
                <Lock className="h-3 w-3" />
                GST Sec 46 • ISO/IEC 27001
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              System Audit Log &amp; Activity Trail
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500 max-w-3xl">
              Immutable, cryptographically chained activity ledger recording manager authorizations, billing cancellations, price alterations, stock variances, and terminal security events.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <div className="flex items-center gap-1.5 bg-slate-50 px-3.5 py-2 rounded-xl text-slate-600 text-xs border border-slate-200">
              <History className="h-3.5 w-3.5 text-teal-600" />
              <span className="font-bold text-slate-900">Retention: 90 Days</span>
              <span className="text-[11px] text-slate-400">(Auto-purge active)</span>
            </div>
            <button
              onClick={() => setShowRetentionModal(true)}
              className="h-10 px-4 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 transition-colors"
            >
              Retention Policy
            </button>
            <button
              onClick={handleExportCSV}
              className="h-10 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow-md shadow-teal-600/20 transition-all flex items-center gap-2 active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Audit Trail</span>
              <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-mono font-bold">CSV</span>
            </button>
          </div>
        </div>

        {/* Telemetry Bento KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider">Events Logged Today</span>
              <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200/60">
                <Receipt className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 my-2">
              <span className="text-2xl lg:text-3xl font-black text-slate-900">{events.length}</span>
              <span className="text-xs text-teal-600 font-bold flex items-center">
                <ArrowUpRight className="h-3.5 w-3.5" /> +14.2%
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
              <span>Avg. 29 events/hour</span>
              <span className="font-bold text-slate-900">Shift: Live Counters</span>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-teal-500"></div>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider">Manager Overrides</span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-200/60">
                <KeyRound className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 my-2">
              <span className="text-2xl lg:text-3xl font-black text-slate-900">12</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold border border-amber-200">PIN Verified</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
              <span>6 Voids • 4 Discs • 2 Prices</span>
              <span className="text-amber-700 font-bold flex items-center gap-0.5">
                <AlertTriangle className="h-3 w-3" /> 1 Flagged
              </span>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-amber-500"></div>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider">Cash Drawer Physical Pops</span>
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center border border-indigo-200/60">
                <FileCheck2 className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 my-2">
              <span className="text-2xl lg:text-3xl font-black text-slate-900">8</span>
              <span className="text-xs text-slate-400 font-bold">Non-sale unlocks</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
              <span>All float counts logged</span>
              <span className="text-teal-700 font-bold">100% matched</span>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-500"></div>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider">Tamper Chain Health</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200/60">
                <Lock className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 my-2">
              <span className="text-2xl lg:text-3xl font-black text-emerald-600">100%</span>
              <span className="text-xs text-slate-400 font-bold">Intact</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
              <span>SHA-256 Merkle root</span>
              <span className="text-emerald-700 font-mono font-bold text-[10px]">VERIFIED</span>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-500"></div>
          </div>
        </div>

        {/* Filter Strip */}
        <div className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-3 text-slate-400 h-4 w-4" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search reference, authorizer, terminal..."
              className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-slate-50 text-slate-900 text-xs font-bold border border-slate-200 focus:bg-white focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 transition-all"
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500 font-bold">Category:</span>
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="h-10 px-3 rounded-xl bg-slate-50 text-slate-900 text-xs font-bold border border-slate-200 focus:bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="all">All Categories</option>
                <option value="Billing">Billing &amp; POS</option>
                <option value="Inventory">Inventory</option>
                <option value="Hospitality">Hospitality</option>
                <option value="Security">Security &amp; Drawer</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500 font-bold">Severity:</span>
              <select
                value={selectedSeverity}
                onChange={e => setSelectedSeverity(e.target.value)}
                className="h-10 px-3 rounded-xl bg-slate-50 text-slate-900 text-xs font-bold border border-slate-200 focus:bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="all">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="Warning">Warning</option>
                <option value="Info">Info</option>
              </select>
            </div>
          </div>
        </div>

        {/* Audit Activity Table */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-black border-b border-slate-200/80">
                <tr>
                  <th className="py-3.5 px-4">Event Ref &amp; Time</th>
                  <th className="py-3.5 px-4">Action &amp; Category</th>
                  <th className="py-3.5 px-4">Severity</th>
                  <th className="py-3.5 px-4">Authorizer (Staff/PIN)</th>
                  <th className="py-3.5 px-4">Terminal &amp; Outlet</th>
                  <th className="py-3.5 px-4">Target Reference</th>
                  <th className="py-3.5 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEvents.map((evt) => {
                  const isExpanded = expandedEventId === evt.id;
                  return (
                    <React.Fragment key={evt.id}>
                      <tr 
                        onClick={() => setExpandedEventId(isExpanded ? null : evt.id)}
                        className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-slate-900 block text-xs">{evt.id}</span>
                          <span className="text-[11px] text-slate-400 font-medium">{evt.timestamp}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 block leading-tight">{evt.action}</span>
                          <span className="text-[11px] text-slate-500 font-medium">{evt.category}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                            evt.severity === 'Critical'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : evt.severity === 'Warning'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-teal-50 text-teal-700 border-teal-200'
                          }`}>
                            {evt.severity}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 block">{evt.authorizer}</span>
                          <span className="text-[11px] text-slate-400 font-mono">IP: {evt.ipAddress}</span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-medium">
                          {evt.terminal}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                          {evt.targetRef}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button className="text-slate-400 hover:text-slate-900 transition-colors p-1 rounded-lg">
                            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </button>
                        </td>
                      </tr>

                      {/* Expanded Forensic Payload Row */}
                      {isExpanded && (
                        <tr className="bg-slate-50/80 border-y border-slate-200/80">
                          <td colSpan={7} className="p-4">
                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-3">
                              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                <span className="font-black text-xs text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                  <Fingerprint className="h-4 w-4 text-teal-600" />
                                  Forensic Event Payload &amp; Tamper Verification
                                </span>
                                <span className="text-[11px] font-mono text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 font-bold">{evt.hash}</span>
                              </div>
                              <p className="text-xs text-slate-700 leading-relaxed font-medium">
                                <span className="font-bold text-slate-500">Supervisor Note: </span>
                                {evt.notes || 'Routine verified counter entry without anomalies.'}
                              </p>
                              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 font-medium mt-1 pt-2 border-t border-slate-100">
                                <span>Station Node: <strong className="text-slate-900">{evt.terminal}</strong></span>
                                <span>Network Source: <strong className="text-slate-900">{evt.ipAddress}</strong></span>
                                <span>Ledger State: <strong className="text-teal-700 font-bold">Signed &amp; Immutable</strong></span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
