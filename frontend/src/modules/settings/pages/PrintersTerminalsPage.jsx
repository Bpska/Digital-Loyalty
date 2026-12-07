import React, { useState, useEffect } from 'react';
import { Cpu, Printer, MapPin } from 'lucide-react';
import { setupApi } from '@/modules/setup/api/setupApi';

export default function PrintersTerminalsPage() {
  const [setup, setSetup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setupApi
      .getStatus()
      .then((data) => alive && setSetup(data))
      .catch((err) => alive && setError(err?.message || 'Failed to load terminals'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  // The setup endpoint exposes the branch's billing terminal and its stock location.
  const terminals = setup?.terminal
    ? [
        {
          id: setup.terminal.id,
          name: setup.terminal.name,
          branch: setup.branch?.name || '-',
          location: setup.location?.name || '-',
          prefix: setup.terminal.invoiceSeriesPrefix || '-'
        }
      ]
    : [];

  return (
    <div className="owner-page-container p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Could not load terminals: {error}
        </div>
      )}

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20">
            Hardware Fleet Control
          </span>
        </div>
        <h1 className="text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">
          Hardware Terminals & Peripheral Printers
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Billing terminals configured for your branch. Printer management is not available yet.
        </p>
      </div>

      {/* Metrics Ribbon */}
      <div className="grid grid-cols-2 gap-4 max-w-xl">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center font-bold">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xl font-bold text-slate-900 dark:text-white font-mono">{terminals.length}</span>
            <div className="text-[11px] text-slate-500">Billing Terminals</div>
          </div>
        </div>
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center font-bold">
            <Printer className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xl font-bold text-slate-400 font-mono">N/A</span>
            <div className="text-[11px] text-slate-500">Mapped Printers</div>
          </div>
        </div>
      </div>

      {/* Terminals */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Cpu className="w-4 h-4 text-teal-500" />
          <span>Point-of-Sale Billing Terminals</span>
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 border-b border-slate-200 dark:border-slate-800 font-semibold">
              <tr>
                <th className="py-2.5 px-3">Terminal Name</th>
                <th className="py-2.5 px-3">Branch</th>
                <th className="py-2.5 px-3">Stock Location</th>
                <th className="py-2.5 px-3">Invoice Prefix</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {terminals.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 px-3 text-center text-slate-400">
                    {loading ? 'Loading terminals...' : 'No billing terminal configured yet. Complete the setup wizard to create one.'}
                  </td>
                </tr>
              ) : (
                terminals.map((term) => (
                  <tr key={term.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200">{term.name}</td>
                    <td className="py-2.5 px-3 text-slate-500">{term.branch}</td>
                    <td className="py-2.5 px-3 text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {term.location}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-teal-600 dark:text-teal-400 font-medium">{term.prefix}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printers: not available */}
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <Printer className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-800 dark:text-white">Printers are not available yet</h3>
        <p className="mx-auto max-w-md text-xs text-slate-500">
          There is no backend service for registering printers, KOT spoolers or testing them yet, so no printers are listed.
        </p>
      </div>
    </div>
  );
}
