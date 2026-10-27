import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function LoadingSkeletonErrorPage() {
  const navigate = useNavigate();
  const [isRetrying, setIsRetrying] = useState(false);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [statusText, setStatusText] = useState('Fetching 48 invoices from Puri Cluster...');
  const [syncState, setSyncState] = useState('Degraded (504)');

  const handleRetrySync = () => {
    setIsRetrying(true);
    setStatusText('Re-establishing Puri Cluster RPC connection...');

    setTimeout(() => {
      setIsRetrying(false);
      setErrorDismissed(true);
      setStatusText('All 48 invoice records synchronized successfully.');
      setSyncState('Online (Synchronized)');
    }, 1800);
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-background font-body-md text-on-surface antialiased">
      <div className="p-6 lg:p-8 flex flex-col gap-5 max-w-[1700px] mx-auto w-full">
        {/* Breadcrumbs & Top Meta Context */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <nav className="flex items-center gap-1.5 text-on-surface-variant text-xs uppercase tracking-wider font-semibold">
              <span className="hover:text-on-surface cursor-pointer" onClick={() => navigate('/dashboard/business')}>Operations</span>
              <span className="material-symbols-outlined text-[13px] opacity-40">chevron_right</span>
              <span>Billing</span>
              <span className="material-symbols-outlined text-[13px] opacity-40">chevron_right</span>
              <span className="text-primary font-bold">Invoices &amp; Receipts</span>
            </nav>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <h1 className="font-headline-lg text-2xl lg:text-3xl font-bold text-on-surface tracking-tight">
                Bills &amp; Invoices Ledger
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-medium">
                Terminal Hub #04
              </span>
            </div>
          </div>

          {/* Quick Context Stat Pills */}
          <div className="flex items-center gap-3 self-start lg:self-auto flex-wrap">
            <div className="bg-surface-container-lowest px-4 py-2 rounded-xl shadow-xs border border-outline-variant/20 flex items-center gap-3">
              <div className="flex flex-col">
                <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Local Cache</span>
                <span className="text-xs font-bold text-on-surface">3 Offline Drafts</span>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-secondary-container"></span>
            </div>

            <div className="bg-surface-container-lowest px-4 py-2 rounded-xl shadow-xs border border-outline-variant/20 flex items-center gap-3">
              <div className="flex flex-col">
                <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Sync State</span>
                <span className={`text-xs font-bold ${errorDismissed ? 'text-primary' : 'text-tertiary'}`}>
                  {syncState}
                </span>
              </div>
              <span className={`w-2.5 h-2.5 rounded-full ${errorDismissed ? 'bg-primary' : 'bg-tertiary animate-pulse'}`}></span>
            </div>
          </div>
        </div>

        {/* Command Bar */}
        <div className="bg-surface-container-lowest rounded-2xl p-3.5 shadow-sm border border-outline-variant/20 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <button className="h-9 px-3.5 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-xl text-xs font-medium flex items-center gap-2 border border-outline-variant/15">
              <span className="material-symbols-outlined text-[18px] text-primary">calendar_today</span>
              <span>Today (14 Oct 2026)</span>
              <span className="material-symbols-outlined text-[16px] text-outline">expand_more</span>
            </button>

            <button className="h-9 px-3.5 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-xl text-xs font-medium flex items-center gap-2 border border-outline-variant/15">
              <span className="material-symbols-outlined text-[18px] text-outline">store</span>
              <span>All Outlets</span>
              <span className="material-symbols-outlined text-[16px] text-outline">expand_more</span>
            </button>

            <div className="relative flex-1 min-w-[220px] max-w-md">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">search</span>
              <input
                type="text"
                placeholder="Search bill #, guest, phone, table..."
                className="w-full h-9 pl-9 pr-3 bg-surface-container-low text-on-surface rounded-xl text-xs border border-outline-variant/15 focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
            <button className="h-9 px-3 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-xl text-xs font-medium flex items-center gap-1.5 border border-outline-variant/15">
              <span className="material-symbols-outlined text-[18px] text-outline">tune</span>
              <span>Filters</span>
            </button>
            <button className="h-9 px-3 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-xl text-xs font-medium flex items-center gap-1.5 border border-outline-variant/15">
              <span className="material-symbols-outlined text-[18px] text-outline">file_download</span>
              <span>Export CSV</span>
            </button>
            <button 
              onClick={() => navigate('/pos/counter')}
              className="h-9 px-4 bg-primary-container text-on-primary hover:bg-primary rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Create Bill</span>
            </button>
          </div>
        </div>

        {/* Error State Banner */}
        {!errorDismissed && (
          <div className="bg-error-container/30 text-on-error-container rounded-2xl p-4 lg:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-tertiary/20 shadow-xs transition-all duration-300">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-tertiary-container/30 text-tertiary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">cloud_off</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-tertiary">
                    Couldn't load latest bills from cloud sync
                  </span>
                  <span className="text-[10px] bg-tertiary-container/20 text-tertiary px-1.5 py-0.2 rounded font-bold uppercase tracking-wider font-mono">
                    HTTP 504
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant max-w-3xl leading-relaxed">
                  Network connection to the Puri cluster database timed out (<span className="font-semibold text-tertiary">Gateway Timeout: Node-East-02</span>). 3 local cached transactions remain safely preserved on this device.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end md:self-auto shrink-0 pt-2 md:pt-0">
              <button
                onClick={() => alert('Diagnostic Report:\n• Local Network: ONLINE\n• Latency: 1420ms\n• DNS: OK\n• Puri RPC Cluster: TIMEOUT (504)')}
                className="text-xs font-medium text-tertiary underline hover:opacity-80 transition-opacity"
              >
                Diagnose Network
              </button>
              <button
                disabled={isRetrying}
                onClick={handleRetrySync}
                className="h-9 px-4 bg-tertiary hover:opacity-90 text-on-tertiary rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 disabled:opacity-60"
              >
                <span className={`material-symbols-outlined text-[18px] ${isRetrying ? 'animate-spin' : ''}`}>
                  refresh
                </span>
                <span>{isRetrying ? 'Retrying...' : 'Retry Sync'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Table Container with Skeleton Shimmer */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-sm overflow-hidden flex flex-col relative min-h-[540px]">
          {/* Floating Center Status Pill */}
          <div className="absolute inset-x-0 top-32 z-20 flex justify-center pointer-events-none">
            <div className="bg-surface-container-lowest/95 backdrop-blur-md px-5 py-2.5 rounded-full shadow-lg border border-outline-variant/20 flex items-center gap-3">
              <div className="relative w-4 h-4 flex items-center justify-center">
                <div className={`w-4 h-4 rounded-full border-2 ${errorDismissed ? 'border-primary' : 'border-primary/20 border-t-primary animate-spin'}`}></div>
              </div>
              <span className="text-xs font-semibold text-on-surface">
                {statusText}
              </span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-bold uppercase ${
                errorDismissed ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant'
              }`}>
                {errorDismissed ? 'Synced' : 'Live'}
              </span>
            </div>
          </div>

          {/* Skeleton Table */}
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left table-fixed min-w-[1100px]">
              <thead>
                <tr className="bg-surface-container-low/70 h-10 text-on-surface-variant text-[11px] uppercase tracking-wider font-semibold border-b border-outline-variant/20">
                  <th className="w-12 px-4 text-center">
                    <input disabled type="checkbox" className="rounded opacity-40" />
                  </th>
                  <th className="w-36 px-4">Invoice #</th>
                  <th className="w-40 px-4">Date &amp; Time</th>
                  <th className="w-48 px-4">Outlet / Terminal</th>
                  <th className="w-52 px-4">Customer / Table</th>
                  <th className="px-4">Items Summary</th>
                  <th className="w-32 px-4 text-right">Amount</th>
                  <th className="w-36 px-4 text-center">Payment Status</th>
                  <th className="w-20 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10 text-on-surface">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
                  <tr key={row} className="h-14 hover:bg-surface-container-low/40 transition-colors">
                    <td className="px-4 text-center">
                      <div className="w-4 h-4 rounded bg-surface-container-highest animate-pulse mx-auto"></div>
                    </td>
                    <td className="px-4">
                      <div className="flex items-center gap-1.5">
                        <div className="h-4 w-24 bg-surface-container-highest rounded animate-pulse"></div>
                        <div className="h-3 w-6 bg-surface-container rounded-sm animate-pulse"></div>
                      </div>
                    </td>
                    <td className="px-4">
                      <div className="flex flex-col gap-1.5">
                        <div className="h-4 w-28 bg-surface-container-highest rounded animate-pulse"></div>
                        <div className="h-3 w-16 bg-surface-container rounded animate-pulse"></div>
                      </div>
                    </td>
                    <td className="px-4">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-surface-container-high"></div>
                        <div className="h-4 w-32 bg-surface-container-highest rounded animate-pulse"></div>
                      </div>
                    </td>
                    <td className="px-4">
                      <div className="flex flex-col gap-1.5">
                        <div className="h-4 w-36 bg-surface-container-highest rounded animate-pulse"></div>
                        <div className="h-3 w-20 bg-surface-container rounded animate-pulse"></div>
                      </div>
                    </td>
                    <td className="px-4">
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-44 bg-surface-container-highest rounded animate-pulse"></div>
                        <div className="h-4 w-8 bg-surface-container-high rounded-full animate-pulse"></div>
                      </div>
                    </td>
                    <td className="px-4 text-right">
                      <div className="h-4 w-20 bg-surface-container-highest rounded animate-pulse ml-auto"></div>
                    </td>
                    <td className="px-4 text-center">
                      <div className="h-6 w-24 bg-surface-container-high rounded-full animate-pulse mx-auto"></div>
                    </td>
                    <td className="px-4 text-right">
                      <div className="w-7 h-7 bg-surface-container-high rounded-lg animate-pulse ml-auto"></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
