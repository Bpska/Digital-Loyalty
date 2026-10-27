import React, { useState } from 'react';
import {
  Send,
  MessageSquare,
  Sparkles,
  TrendingUp,
  Users,
  CheckCircle2,
  Calendar,
  Clock,
  Plus,
  BarChart3,
  Search,
  ExternalLink,
  ChevronRight,
  X,
  Phone,
  Smartphone,
  Copy,
  ReceiptIndianRupee
} from 'lucide-react';
const money = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(v || 0));

export default function MarketingCampaignsPage() {
  const [campaigns, setCampaigns] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_campaigns');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // New campaign form state
  const [newCamp, setNewCamp] = useState({
    title: 'Festival Dining Discount',
    channel: 'WhatsApp Cloud API',
    audience: 'All Registered Members',
    previewText: 'Hello {{name}}! Enjoy 15% off your visit this week. Use code FESTIVE15.'
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleCreateCampaign = (e) => {
    e.preventDefault();
    const created = {
      id: `CMP-${Date.now().toString().slice(-4)}`,
      title: newCamp.title,
      channel: newCamp.channel,
      audience: newCamp.audience,
      status: 'SCHEDULED',
      reachCount: 50,
      deliveryRate: '100%',
      ctr: '0.0%',
      revenueGenerated: 0,
      createdDate: 'Today'
    };
    const updated = [created, ...campaigns];
    setCampaigns(updated);
    localStorage.setItem('klyro_campaigns', JSON.stringify(updated));
    setIsCreateModalOpen(false);
    showToast(`Campaign broadcast scheduled via ${newCamp.channel}!`);
  };

  const totalAttributed = campaigns.reduce((s, c) => s + c.attributedRevenue, 0);
  const totalConversions = campaigns.reduce((s, c) => s + c.conversionsCount, 0);

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header Card */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-6 text-white shadow-xl shadow-slate-900/10 border border-slate-700/50">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300 border border-emerald-500/30">
              Omnichannel Growth Engine
            </span>
            <span className="text-slate-500">•</span>
            <span className="flex items-center gap-1.5 text-xs text-slate-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Meta WhatsApp Cloud API Connected
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Marketing Campaigns & WhatsApp Broadcasts
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl">
            Engage customers via WhatsApp, SMS, and App Push notifications with automated lifecycle triggers and tracked footfall attribution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => showToast('Generating 30-day campaign ROI analytics report...')}
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
          >
            <BarChart3 className="h-4 w-4 text-slate-400" />
            <span>ROI Analytics</span>
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>Create Campaign</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Attributed Revenue (30d)</div>
          <div className="mt-2 text-2xl font-black text-emerald-700">{money(totalAttributed)}</div>
          <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>+22.4% vs previous cycle</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Footfall Converted</div>
          <div className="mt-2 text-2xl font-black text-slate-900">{totalConversions} Guests</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-400">Directly attributed visits</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">WhatsApp Delivery Rate</div>
          <div className="mt-2 text-2xl font-black text-teal-700">98.6%</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-400">Zero template rejection</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Avg Voucher Redemption</div>
          <div className="mt-2 text-2xl font-black text-purple-700">16.4%</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-400">Above industry 8% baseline</div>
        </div>
      </div>

      {/* Campaigns Directory Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <h3 className="font-bold text-slate-900 text-sm">Broadcast History & Scheduled Automations</h3>
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Filter campaigns..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {campaigns.map((cmp) => (
            <div key={cmp.id} className="py-5 hover:bg-slate-50/50 transition-colors rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cmp.channelBadge}`}>
                    {cmp.channel}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-slate-400">{cmp.id}</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-[11px] font-semibold text-slate-500">{cmp.scheduledDate}</span>
                </div>
                <h4 className="text-sm font-black text-slate-900">{cmp.title}</h4>
                <p className="text-xs text-slate-600 font-sans italic bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  "{cmp.previewText}"
                </p>
                <div className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
                  <Users className="h-3 w-3 text-slate-400" />
                  <span>Audience: {cmp.audience}</span>
                </div>
              </div>

              {/* Stats & Actions */}
              <div className="flex flex-wrap lg:flex-nowrap items-center gap-6 shrink-0 pt-2 lg:pt-0">
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-500 uppercase">Revenue</div>
                  <div className="font-black text-emerald-700 text-sm mt-0.5">{money(cmp.attributedRevenue)}</div>
                  <div className="text-[10px] text-slate-400">{cmp.conversionsCount} converted</div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-bold text-slate-500 uppercase">Open Rate</div>
                  <div className="font-black text-teal-700 text-sm mt-0.5">{cmp.openRate}</div>
                  <div className="text-[10px] text-slate-400">{cmp.deliveredCount} delivered</div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => showToast(`Triggered test message preview for ${cmp.id} to your WhatsApp number!`)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
                  >
                    Test Send
                  </button>
                  <button
                    onClick={() => showToast(`Duplicating campaign ${cmp.id}...`)}
                    className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors shadow-xs"
                  >
                    Duplicate
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Broadcast Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Send className="h-5 w-5 text-teal-600" />
                <h3 className="font-bold text-slate-900">Create Broadcast Campaign</h3>
              </div>
              <button onClick={() => setIsCreateModalOpen(false)} className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700">Campaign Title *</label>
                <input
                  type="text"
                  required
                  value={newCamp.title}
                  onChange={(e) => setNewCamp({ ...newCamp, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Dispatch Channel</label>
                  <select
                    value={newCamp.channel}
                    onChange={(e) => setNewCamp({ ...newCamp, channel: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="WhatsApp Cloud API">WhatsApp Cloud API</option>
                    <option value="SMS Broadcast (DLT)">SMS Broadcast (DLT)</option>
                    <option value="App Push Notification">App Push Notification</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Target Audience</label>
                  <select
                    value={newCamp.audience}
                    onChange={(e) => setNewCamp({ ...newCamp, audience: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="VIP Gold & Platinum Members (482 Guests)">VIP Gold & Platinum</option>
                    <option value="All Verified Members (1,842 Guests)">All Verified Members</option>
                    <option value="Dine-in Weekend Frequent (850 Guests)">Dine-in Foodies</option>
                    <option value="Inactive > 45 Days (320 Guests)">Winback Inactive Guests</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Message Body (Supports Variable Tags)</label>
                <textarea
                  rows={4}
                  required
                  value={newCamp.previewText}
                  onChange={(e) => setNewCamp({ ...newCamp, previewText: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <span className="text-[10px] text-slate-400 block mt-1">
                  Tags supported: <code>{"{{name}}"}</code>, <code>{"{{points}}"}</code>, <code>{"{{voucher}}"}</code>
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 text-xs font-black text-white hover:bg-teal-500 shadow-md shadow-teal-600/20"
                >
                  Launch Broadcast
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
