import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageSquare,
  Send,
  Plus,
  Search,
  Radio,
  Megaphone,
  Sparkles,
  Users,
  Trash2,
  Clock,
  CheckCheck,
  Phone,
  X,
  Tag,
  Image as ImageIcon,
  RefreshCw,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { chatApi, EMPTY_CHAT_DATA } from '../api/chatApi';

const STATUS_GRADIENTS = [
  { id: 'emerald', label: 'Emerald', cls: 'from-emerald-600 to-teal-700' },
  { id: 'indigo', label: 'Indigo', cls: 'from-indigo-600 to-violet-700' },
  { id: 'amber', label: 'Amber', cls: 'from-amber-500 to-orange-600' },
  { id: 'rose', label: 'Rose', cls: 'from-rose-500 to-pink-600' },
  { id: 'slate', label: 'Midnight', cls: 'from-slate-800 to-slate-950' },
];

export default function LaneChatPage() {
  const { user } = useAuthStore();
  const { businessCategory, getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch?.();

  const businessId =
    user?.business?.id ||
    user?.memberships?.[0]?.businessId ||
    activeBranch?.businessId ||
    '';
  const businessName =
    user?.business?.name ||
    user?.memberships?.[0]?.business?.name ||
    activeBranch?.name ||
    'Your Business';
  const activeCategory = (
    user?.businessCategory ||
    user?.business?.category ||
    user?.memberships?.[0]?.business?.category ||
    businessCategory ||
    'BUSINESS'
  ).toUpperCase();

  const [activeTab, setActiveTab] = useState('CHAT'); // CHAT | STATUS | CAMPAIGN
  const [data, setData] = useState(EMPTY_CHAT_DATA);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);

  // New Chat Modal
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatForm, setNewChatForm] = useState({
    customerName: '',
    customerPhone: '',
    channel: 'LANE_CHAT',
    initialMessage: '',
  });

  // Status Form
  const [statusForm, setStatusForm] = useState({
    title: '',
    caption: '',
    category: 'OFFER',
    mediaUrl: '',
    bgColor: STATUS_GRADIENTS[0].cls,
  });
  const [publishingStatus, setPublishingStatus] = useState(false);

  // Campaign Form
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    audienceSegment: 'ALL',
    channel: 'LANE_CHAT',
    offerCode: '',
    message: '',
  });
  const [launchingCampaign, setLaunchingCampaign] = useState(false);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await chatApi.getOverview(businessId);
      const next = res || EMPTY_CHAT_DATA;
      setData(next);
      if (!selectedThreadId && next.threads?.length > 0) {
        setSelectedThreadId(next.threads[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [businessId]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.threads || [];
    return (data.threads || []).filter(
      (t) =>
        t.customerName?.toLowerCase().includes(q) ||
        t.customerPhone?.toLowerCase().includes(q) ||
        t.lastMessage?.toLowerCase().includes(q),
    );
  }, [data.threads, searchQuery]);

  const activeThread = useMemo(
    () => (data.threads || []).find((t) => t.id === selectedThreadId) || null,
    [data.threads, selectedThreadId],
  );

  const handleCreateThread = async (e) => {
    e.preventDefault();
    if (!newChatForm.customerName.trim()) return;
    setSending(true);
    try {
      const res = await chatApi.createThread({
        businessId,
        ...newChatForm,
        senderName: businessName,
      });
      const created = res?.data?.thread || res?.thread;
      await loadOverview();
      if (created?.id) setSelectedThreadId(created.id);
      setNewChatOpen(false);
      setNewChatForm({
        customerName: '',
        customerPhone: '',
        channel: 'LANE_CHAT',
        initialMessage: '',
      });
    } finally {
      setSending(false);
    }
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!activeThread || !messageText.trim() || sending) return;
    setSending(true);
    try {
      await chatApi.sendMessage(activeThread.id, {
        businessId,
        text: messageText.trim(),
        sender: 'BUSINESS',
        senderName: businessName,
      });
      setMessageText('');
      await loadOverview();
    } finally {
      setSending(false);
    }
  };

  const handleCreateStatus = async (e) => {
    e.preventDefault();
    if (!statusForm.title.trim() || !statusForm.caption.trim() || publishingStatus) return;
    setPublishingStatus(true);
    try {
      await chatApi.createStatus({
        businessId,
        ...statusForm,
      });
      setStatusForm({
        title: '',
        caption: '',
        category: 'OFFER',
        mediaUrl: '',
        bgColor: STATUS_GRADIENTS[0].cls,
      });
      await loadOverview();
    } finally {
      setPublishingStatus(false);
    }
  };

  const handleDeleteStatus = async (id) => {
    await chatApi.deleteStatus(id, businessId);
    await loadOverview();
  };

  const handleRunCampaign = async (e) => {
    e.preventDefault();
    if (!campaignForm.name.trim() || !campaignForm.message.trim() || launchingCampaign) return;
    setLaunchingCampaign(true);
    try {
      await chatApi.runCampaign({
        businessId,
        ...campaignForm,
      });
      setCampaignForm({
        name: '',
        audienceSegment: 'ALL',
        channel: 'LANE_CHAT',
        offerCode: '',
        message: '',
      });
      await loadOverview();
    } finally {
      setLaunchingCampaign(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-900 via-slate-900 to-teal-950 p-6 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-300 mb-2">
              <MessageSquare className="h-3.5 w-3.5" />
              LANE CHAT™ • {activeCategory} CUSTOMER MESSAGING HUB
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">{businessName} — Lane Chat</h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Direct customer chat, 24-hour Status updates, and targeted promotional campaigns across all panels.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-2 text-xs font-semibold text-white transition"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Sync
            </button>
            <button
              onClick={() => {
                setActiveTab('CHAT');
                setNewChatOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition"
            >
              <Plus className="h-4 w-4" />
              New Chat
            </button>
          </div>
        </div>

        {/* Section Tabs: Chat | Status | Run Campaign */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-4">
          {[
            { id: 'CHAT', label: 'Chat', icon: MessageSquare, count: (data.threads || []).length },
            { id: 'STATUS', label: 'Status', icon: Radio, count: (data.statuses || []).length },
            { id: 'CAMPAIGN', label: 'Run Campaign', icon: Megaphone, count: (data.campaigns || []).length },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? 'bg-white text-slate-900 shadow-md'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    active ? 'bg-emerald-100 text-emerald-800' : 'bg-white/15 text-white'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: CHAT */}
      {activeTab === 'CHAT' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[540px]">
          {/* Threads List */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden">
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search customers or messages..."
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                onClick={() => setNewChatOpen(true)}
                className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
                title="Start New Chat"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {filteredThreads.length === 0 ? (
                <div className="p-8 text-center">
                  <MessageSquare className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">No conversations yet</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Start a new chat with a customer or guest.
                  </p>
                  <button
                    onClick={() => setNewChatOpen(true)}
                    className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                  >
                    <Plus className="h-3.5 w-3.5" /> Start Chat
                  </button>
                </div>
              ) : (
                filteredThreads.map((thread) => {
                  const isSelected = activeThread?.id === thread.id;
                  return (
                    <button
                      key={thread.id}
                      onClick={() => setSelectedThreadId(thread.id)}
                      className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 ${
                        isSelected
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-l-4 border-emerald-500'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-bold text-sm flex items-center justify-center shrink-0">
                        {(thread.customerName || 'G').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {thread.customerName}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {thread.updatedAt ? new Date(thread.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {thread.lastMessage || 'No messages yet'}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Conversation */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden">
            {!activeThread ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
                <MessageSquare className="h-12 w-12 text-slate-300 dark:text-slate-700 mb-3" />
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Select a conversation or start a new chat
                </h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Message customers directly, send booking or order updates, and share offers in real time.
                </p>
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center">
                      {(activeThread.customerName || 'G').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {activeThread.customerName}
                      </h3>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        {activeThread.customerPhone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {activeThread.customerPhone}
                          </span>
                        )}
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold">
                          {activeThread.channel || 'LANE_CHAT'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-slate-50/70 dark:bg-slate-950/40 max-h-[380px]">
                  {(activeThread.messages || []).length === 0 ? (
                    <div className="text-center text-xs text-slate-400 py-10">
                      No messages in this thread yet. Say hello below!
                    </div>
                  ) : (
                    activeThread.messages.map((m) => {
                      const isBiz = m.sender === 'BUSINESS';
                      return (
                        <div key={m.id} className={`flex ${isBiz ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm ${
                              isBiz
                                ? 'bg-emerald-600 text-white rounded-br-sm'
                                : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-sm'
                            }`}
                          >
                            <div className="leading-relaxed whitespace-pre-wrap">{m.text}</div>
                            <div
                              className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                                isBiz ? 'text-emerald-100' : 'text-slate-400'
                              }`}
                            >
                              <span>
                                {m.createdAt
                                  ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                  : ''}
                              </span>
                              {isBiz && <CheckCheck className="h-3 w-3" />}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Quick Templates */}
                <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
                  {[
                    'Thank you for visiting us! We hope you had a great experience.',
                    'Your order / booking is confirmed and ready.',
                    'Special 10% loyalty discount is active for your next visit!',
                  ].map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setMessageText(tpl)}
                      className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 transition"
                    >
                      {tpl.slice(0, 38)}...
                    </button>
                  ))}
                </div>

                {/* Composer */}
                <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={sending || !messageText.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50 shadow-sm"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: STATUS */}
      {activeTab === 'STATUS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Status Builder */}
          <form
            onSubmit={handleCreateStatus}
            className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Radio className="h-4 w-4 text-emerald-600" />
              Post 24-Hour Status Update
            </h2>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Status Headline *
              </label>
              <input
                type="text"
                value={statusForm.title}
                onChange={(e) => setStatusForm({ ...statusForm, title: e.target.value })}
                placeholder="e.g. Weekend Flash Deal — Flat 20% Off!"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Caption / Details *
              </label>
              <textarea
                rows={3}
                value={statusForm.caption}
                onChange={(e) => setStatusForm({ ...statusForm, caption: e.target.value })}
                placeholder="Write what customers see on their HeyLane Status feed..."
                className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Category
                </label>
                <select
                  value={statusForm.category}
                  onChange={(e) => setStatusForm({ ...statusForm, category: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="OFFER">Special Offer</option>
                  <option value="NEW_ARRIVAL">New Arrival</option>
                  <option value="ANNOUNCEMENT">Announcement</option>
                  <option value="EVENT">Live Event</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Theme Color
                </label>
                <div className="flex items-center gap-1.5 pt-1">
                  {STATUS_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setStatusForm({ ...statusForm, bgColor: g.cls })}
                      className={`h-7 w-7 rounded-full bg-gradient-to-br ${g.cls} ${
                        statusForm.bgColor === g.cls ? 'ring-2 ring-offset-2 ring-emerald-500' : ''
                      }`}
                      title={g.label}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1">
                <ImageIcon className="h-3.5 w-3.5" /> Image URL (Optional)
              </label>
              <input
                type="url"
                value={statusForm.mediaUrl}
                onChange={(e) => setStatusForm({ ...statusForm, mediaUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={publishingStatus || !statusForm.title.trim() || !statusForm.caption.trim()}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50 shadow-md shadow-emerald-600/20"
            >
              {publishingStatus ? 'Publishing...' : 'Publish Status (24h)'}
            </button>
          </form>

          {/* Active Statuses */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Active Status Updates ({(data.statuses || []).length})
              </h2>
              <span className="text-xs text-slate-500">Visible to your customers for 24 hours</span>
            </div>

            {(data.statuses || []).length === 0 ? (
              <div className="p-10 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                <Radio className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">No active statuses</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Post a Status update on the left to notify customers of deals, fresh stock, or room availability.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {data.statuses.map((st) => (
                  <div
                    key={st.id}
                    className={`relative rounded-2xl p-5 text-white bg-gradient-to-br ${st.bgColor || 'from-emerald-600 to-teal-700'} shadow-md flex flex-col justify-between min-h-[190px]`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/20">
                          {st.category || 'UPDATE'}
                        </span>
                        <button
                          onClick={() => handleDeleteStatus(st.id)}
                          className="p-1 rounded-lg bg-black/20 hover:bg-black/40 text-white"
                          title="Delete Status"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {st.mediaUrl && (
                        <img
                          src={st.mediaUrl}
                          alt={st.title}
                          className="w-full h-24 object-cover rounded-xl mb-2 border border-white/20"
                        />
                      )}
                      <h3 className="text-sm font-extrabold">{st.title}</h3>
                      <p className="text-xs text-white/90 mt-1 leading-relaxed">{st.caption}</p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-white/15 flex items-center justify-between text-[10px] text-white/80">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {st.createdAt ? new Date(st.createdAt).toLocaleString() : 'Active'}
                      </span>
                      <span>24h Story</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: RUN CAMPAIGN */}
      {activeTab === 'CAMPAIGN' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleRunCampaign}
            className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-emerald-600" />
              Run Customer Campaign
            </h2>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Campaign Name *
              </label>
              <input
                type="text"
                value={campaignForm.name}
                onChange={(e) => setCampaignForm({ ...campaignForm, name: e.target.value })}
                placeholder="e.g. Festive Loyalty Blast"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Target Audience
                </label>
                <select
                  value={campaignForm.audienceSegment}
                  onChange={(e) => setCampaignForm({ ...campaignForm, audienceSegment: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="ALL">All Customers</option>
                  <option value="VIP">VIP & Repeat Customers</option>
                  <option value="RECENT">Recent Visitors</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Channel
                </label>
                <select
                  value={campaignForm.channel}
                  onChange={(e) => setCampaignForm({ ...campaignForm, channel: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="LANE_CHAT">Lane Chat Broadcast</option>
                  <option value="WHATSAPP">WhatsApp Business</option>
                  <option value="SMS">SMS + Lane Chat</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1">
                <Tag className="h-3.5 w-3.5" /> Promo / Offer Code (Optional)
              </label>
              <input
                type="text"
                value={campaignForm.offerCode}
                onChange={(e) => setCampaignForm({ ...campaignForm, offerCode: e.target.value.toUpperCase() })}
                placeholder="e.g. HEYLANE20"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Campaign Message *
              </label>
              <textarea
                rows={4}
                value={campaignForm.message}
                onChange={(e) => setCampaignForm({ ...campaignForm, message: e.target.value })}
                placeholder="Write your broadcast message to customers..."
                className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={launchingCampaign || !campaignForm.name.trim() || !campaignForm.message.trim()}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50 shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              {launchingCampaign ? 'Launching Campaign...' : 'Launch Campaign Now'}
            </button>
          </form>

          {/* Campaign History */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Campaign History ({(data.campaigns || []).length})
              </h2>
              <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> {(data.contacts || []).length} registered customers
              </span>
            </div>

            {(data.campaigns || []).length === 0 ? (
              <div className="p-10 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                <Megaphone className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">No campaigns launched yet</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Create and launch a campaign on the left to reach your customers.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {data.campaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{camp.name}</h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          {camp.status || 'SENT'}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {camp.createdAt ? new Date(camp.createdAt).toLocaleString() : ''}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                      {camp.message}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                      <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold">
                        Audience: {camp.audienceSegment} ({camp.audienceCount ?? 0})
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold">
                        Channel: {camp.channel}
                      </span>
                      {camp.offerCode && (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                          Code: {camp.offerCode}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* New Chat Modal */}
      {newChatOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Start New Lane Chat</h3>
              <button onClick={() => setNewChatOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateThread} className="p-4 space-y-3">
              {(data.contacts || []).length > 0 && (
                <div>
                  <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                    Quick Pick Registered Customer
                  </label>
                  <select
                    onChange={(e) => {
                      const c = (data.contacts || []).find((x) => x.id === e.target.value);
                      if (c) {
                        setNewChatForm((f) => ({
                          ...f,
                          customerName: c.name || '',
                          customerPhone: c.phone || '',
                        }));
                      }
                    }}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="">-- Select customer --</option>
                    {data.contacts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.phone ? `(${c.phone})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Customer / Guest Name *
                </label>
                <input
                  type="text"
                  required
                  value={newChatForm.customerName}
                  onChange={(e) => setNewChatForm({ ...newChatForm, customerName: e.target.value })}
                  placeholder="Enter customer name"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={newChatForm.customerPhone}
                  onChange={(e) => setNewChatForm({ ...newChatForm, customerPhone: e.target.value })}
                  placeholder="+91 ..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  First Message (Optional)
                </label>
                <textarea
                  rows={2}
                  value={newChatForm.initialMessage}
                  onChange={(e) => setNewChatForm({ ...newChatForm, initialMessage: e.target.value })}
                  placeholder="Hello! How can we help you today?"
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewChatOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending || !newChatForm.customerName.trim()}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold disabled:opacity-50"
                >
                  {sending ? 'Opening...' : 'Open Chat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
