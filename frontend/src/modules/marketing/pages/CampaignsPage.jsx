import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React from 'react';
import { Send, BarChart3, Plus } from 'lucide-react';

export default function MarketingCampaignsPage() {
  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-800 mb-1">
            <PageBreadcrumbTrail as="span" className="contents"><span>Customer & Loyalty</span>
            <span className="text-slate-300">/</span>
            <span className="text-emerald-700 font-bold">Marketing</span>
            <span className="text-slate-400">•</span></PageBreadcrumbTrail>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-medium normal-case">
              Omnichannel Growth Engine
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-2.5">
            <Send className="w-7 h-7 text-emerald-600" />
            <span>Marketing Campaigns & WhatsApp Broadcasts</span>
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1 max-w-2xl">
            Engage customers via WhatsApp, SMS, and App Push notifications with tracked footfall attribution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled
            className="flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-400 border border-slate-200 cursor-not-allowed shadow-xs"
          >
            <BarChart3 className="h-4 w-4" />
            <span>ROI Analytics</span>
          </button>
          <button
            type="button"
            disabled
            className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 border border-emerald-200 cursor-not-allowed"
          >
            <Plus className="h-4 w-4" />
            <span>Create Campaign</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {['Attributed Revenue (30d)', 'Footfall Converted', 'Messages Sent', 'Active Campaigns'].map((label) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</div>
            <div className="mt-2 text-2xl font-black text-slate-400">N/A</div>
            <div className="mt-1 text-[11px] font-semibold text-slate-400">Not available yet</div>
          </div>
        ))}
      </div>

      {/* Not available state */}
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <Send className="h-6 w-6" />
        </div>
        <h2 className="text-base font-bold text-slate-800">Campaigns are not available yet</h2>
        <p className="mx-auto max-w-md text-xs text-slate-500">
          The marketing campaign service has not been built on the backend, so there are no campaigns to show and none can be created
          yet. Once it is available, your campaigns and their results will appear here.
        </p>
      </div>
    </div>
  );
}
