import { countSuffix } from '@/shared/utils/countDisplay';
import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import LaneChatMobile from '../components/LaneChatMobile';
import { useNavigate } from 'react-router-dom';
import {
  MessageSquare,
  Send,
  Plus,
  Search,
  Radio,
  Trash2,
  Clock,
  Check,
  CheckCheck,
  Phone,
  X,
  Image as ImageIcon,
  RefreshCw,
  User,
  Store,
  SlidersHorizontal,
  Upload,
  Loader2,
} from 'lucide-react';

function DualBubbleIllustration({ size = 84 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 112 96" fill="none" className="mx-auto select-none">
      {/* Back soft translucent bubble */}
      <path
        d="M52 24C52 17.373 57.373 12 64 12H96C102.627 12 108 17.373 108 24V52C108 58.627 102.627 64 96 64H88L93 74L78 64H64C57.373 64 52 58.627 52 52V24Z"
        fill="color-mix(in srgb, var(--cafe-accent, #4F46E5) 16%, transparent)"
      />
      {/* Shadow ellipse */}
      <ellipse cx="48" cy="84" rx="28" ry="5" fill="color-mix(in srgb, var(--cafe-accent, #4F46E5) 14%, transparent)" />
      {/* Front vibrant accent bubble */}
      <path
        d="M10 24C10 15.163 17.163 8 26 8H66C74.837 8 82 15.163 82 24V52C82 60.837 74.837 68 66 68H54L40 80V68H26C17.163 68 10 60.837 10 52V24Z"
        fill="var(--cafe-accent, #4F46E5)"
      />
      {/* Three white dots */}
      <circle cx="32" cy="38" r="4.2" fill="var(--cafe-accent-text, #FFFFFF)" />
      <circle cx="46" cy="38" r="4.2" fill="var(--cafe-accent-text, #FFFFFF)" />
      <circle cx="60" cy="38" r="4.2" fill="var(--cafe-accent-text, #FFFFFF)" />
      {/* Spark lines */}
      <path d="M89 10L93 4M95 16L102 13M96 24L103 24" stroke="var(--cafe-accent, #4F46E5)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { API_URL, getImageUrl, safeErrorMessage } from '@/core/api/httpClient';
import { chatApi, EMPTY_CHAT_DATA } from '../api/chatApi';

function readStatusPhotoAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No photo selected'));
      return;
    }
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (file.type && !allowedTypes.includes(file.type.toLowerCase())) {
      reject(new Error('Please choose a JPEG, PNG, or WebP photo.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected photo.'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      if (file.size <= 1.2 * 1024 * 1024 && rawDataUrl.startsWith('data:image/')) {
        resolve(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxSide = 1280;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputMime, 0.85));
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

const STATUS_GRADIENTS = [
  { id: 'emerald', label: 'Emerald', cls: 'from-[#059669] to-[#0F766E]' },
  { id: 'indigo', label: 'Indigo', cls: 'from-indigo-600 to-violet-700' },
  { id: 'amber', label: 'Amber', cls: 'from-amber-500 to-orange-600' },
  { id: 'rose', label: 'Rose', cls: 'from-[#F43F5E] to-[#DB2777]' },
  { id: 'slate', label: 'Midnight', cls: 'from-slate-800 to-slate-950' },
];

const AVATAR_TONES = [
  { bg: '#143326', text: '#FFFFFF' },
  { bg: '#1F7A4C', text: '#FFFFFF' },
  { bg: '#F6ECD9', text: '#8A5A19' },
  { bg: '#E1F3EA', text: '#1D6B48' },
];

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarTone(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

function formatThreadTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday - startOfDate) / 86400000);
  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString([], { day: '2-digit', month: 'short' });
}

/** Phones and tablets get their own messenger layout. */
function useCompactScreen() {
  const query = '(max-width: 1023px)';
  const [compact, setCompact] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setCompact(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return compact;
}

export default function LaneChatPage() {
  const navigate = useNavigate();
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

  
  const isCompact = useCompactScreen();
  const [activeTab, setActiveTab] = useState('CHAT'); // CHAT | STATUS | PROFILE
  const [threadFilter, setThreadFilter] = useState('ALL'); // ALL | UNREAD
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
  const [uploadingStatusPhoto, setUploadingStatusPhoto] = useState(false);
  const [statusUploadError, setStatusUploadError] = useState('');
  const statusFileInputRef = useRef(null);

  const loadOverview = async () => {
    if (!businessId) {
      setData(EMPTY_CHAT_DATA);
      setSelectedThreadId(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await chatApi.getOverview(businessId);
      const next = res || EMPTY_CHAT_DATA;
      setData(next);
      if (next.threads?.length > 0) {
        setSelectedThreadId((prev) =>
          prev && next.threads.some((t) => t.id === prev) ? prev : null,
        );
      } else {
        setSelectedThreadId(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
    const timer = setInterval(() => {
      loadOverview();
    }, 4000);
    return () => clearInterval(timer);
  }, [businessId]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return undefined;
    const streamUrl = `${API_URL}/customer/chat/stream`;
    const es = new EventSource(streamUrl);
    es.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (!parsed?.businessId || !businessId || parsed.businessId === businessId) {
          loadOverview();
        }
      } catch {
        loadOverview();
      }
    };
    return () => {
      es.close();
    };
  }, [businessId]);

  const totalUnreadCount = useMemo(
    () => (data.threads || []).reduce((sum, t) => sum + Number(t.unreadCount || 0), 0),
    [data.threads],
  );

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data.threads || []).filter((t) => {
      if (threadFilter === 'UNREAD' && Number(t.unreadCount || 0) <= 0) return false;
      if (!q) return true;
      return (
        t.customerName?.toLowerCase().includes(q) ||
        t.customerPhone?.toLowerCase().includes(q) ||
        t.lastMessage?.toLowerCase().includes(q)
      );
    });
  }, [data.threads, searchQuery, threadFilter]);

  const activeThread = useMemo(
    () => (data.threads || []).find((t) => t.id === selectedThreadId) || null,
    [data.threads, selectedThreadId],
  );

  useEffect(() => {
    if (!activeThread?.id) return;
    const hasUnseenCustomer = (activeThread.messages || []).some(
      (m) => m.sender === 'CUSTOMER' && !m.seen,
    );
    if (!hasUnseenCustomer) return;
    chatApi
      .markSeen(activeThread.id, { reader: 'BUSINESS', businessId })
      .then(() => loadOverview())
      .catch(() => {});
  }, [activeThread?.id, activeThread?.messages?.length, businessId, loadOverview]);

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
        businessId: activeThread.businessId || businessId,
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

  const handleStatusPhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatusUploadError('');
    setUploadingStatusPhoto(true);
    try {
      const dataUrl = await readStatusPhotoAsDataUrl(file);
      const res = await chatApi.uploadStatusPhoto(dataUrl);
      const uploadedUrl = res?.mediaUrl || res?.url || res?.data?.mediaUrl || res?.data?.url || '';
      if (!uploadedUrl) {
        throw new Error('Server did not return a status photo URL.');
      }
      setStatusForm((prev) => ({ ...prev, mediaUrl: uploadedUrl }));
    } catch (err) {
      setStatusUploadError(safeErrorMessage(err, 'Unable to upload status photo.'));
    } finally {
      setUploadingStatusPhoto(false);
    }
  };

  const handleCreateStatus = async (e) => {
    e.preventDefault();
    if (!statusForm.title.trim() || (!statusForm.caption.trim() && !statusForm.mediaUrl) || publishingStatus || uploadingStatusPhoto) return;
    setStatusUploadError('');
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
    } catch (err) {
      setStatusUploadError(safeErrorMessage(err, 'Unable to publish status update.'));
    } finally {
      setPublishingStatus(false);
    }
  };

  const handleDeleteStatus = async (id) => {
    await chatApi.deleteStatus(id, businessId);
    await loadOverview();
  };

  const statusPanel = (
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
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <ImageIcon className="h-3.5 w-3.5" /> Status Photo (Optional)
                </span>
                <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                  Auto-deletes after 24h
                </span>
              </label>

              <input
                ref={statusFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleStatusPhotoSelect}
                className="hidden"
              />

              {statusForm.mediaUrl ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 bg-slate-50 dark:bg-slate-800/60 space-y-2">
                  <div className="relative overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-900">
                    <img
                      src={getImageUrl(statusForm.mediaUrl) || statusForm.mediaUrl}
                      alt="Uploaded status preview"
                      className="w-full h-32 object-cover"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-semibold">
                      Expires in 24h
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={uploadingStatusPhoto}
                      onClick={() => statusFileInputRef.current?.click()}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingStatusPhoto ? 'Uploading...' : 'Change Photo'}
                    </button>
                    <button
                      type="button"
                      disabled={uploadingStatusPhoto}
                      onClick={() => setStatusForm((prev) => ({ ...prev, mediaUrl: '' }))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                    >
                      <X className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={uploadingStatusPhoto}
                  onClick={() => statusFileInputRef.current?.click()}
                  className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-emerald-500/40 hover:border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  {uploadingStatusPhoto ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading photo from device...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Upload Photo from Device
                    </>
                  )}
                </button>
              )}

              {statusUploadError && (
                <p className="mt-1.5 text-[11px] font-medium text-rose-600">{statusUploadError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={publishingStatus || uploadingStatusPhoto || !statusForm.title.trim() || (!statusForm.caption.trim() && !statusForm.mediaUrl)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50 shadow-md shadow-emerald-600/20"
            >
              {publishingStatus ? 'Publishing...' : 'Publish Status (24h)'}
            </button>
          </form>

          {/* Active Statuses */}
          <div className="max-lg:order-first lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Active Status Updates {countSuffix((data.statuses || []).length)}
              </h2>
              <span className="text-xs text-slate-500">Visible to your customers for 24 hours</span>
            </div>

            {(data.statuses || []).length === 0 ? (
              <div className="p-10 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                <Radio className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">No active statuses</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Post a status update to tell customers about deals and fresh items.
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
                          src={getImageUrl(st.mediaUrl) || st.mediaUrl}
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
      
  );

  const profilePanel = (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm max-w-2xl space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-extrabold text-xl">
              {businessName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{businessName}</h2>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{activeCategory} • Lane Chat Profile</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 p-3 text-center">
              <div className="text-lg font-extrabold text-slate-900">{(data.threads || []).length}</div>
              <div className="text-[11px] text-slate-500">Active Chats</div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 text-center">
              <div className="text-lg font-extrabold text-slate-900">{(data.statuses || []).length}</div>
              <div className="text-[11px] text-slate-500">Live Statuses</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/settings/heylane-page')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:opacity-90 transition"
            >
              <Store className="h-4 w-4" />
              Edit Store Profile
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('CHAT')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
            >
              Back to Chats
            </button>
          </div>
        </div>
      
  );

  return (
    <div className="owner-page-container cafe-discovery-page max-w-[1480px] mx-auto pt-2 pb-2">
      {isCompact ? (
        <LaneChatMobile
          businessName={businessName}
          tab={activeTab}
          setTab={setActiveTab}
          threads={filteredThreads}
          unreadCount={totalUnreadCount}
          filter={threadFilter}
          setFilter={setThreadFilter}
          search={searchQuery}
          setSearch={setSearchQuery}
          activeThread={activeThread}
          onOpenThread={setSelectedThreadId}
          onCloseThread={() => setSelectedThreadId(null)}
          messageText={messageText}
          setMessageText={setMessageText}
          onSend={handleSendMessage}
          sending={sending}
          onNewChat={() => setNewChatOpen(true)}
          onExit={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/restaurant/dashboard'))}
          statusPanel={statusPanel}
          category={activeCategory}
          chatCount={(data.threads || []).length}
          statusCount={(data.statuses || []).length}
          onEditProfile={() => navigate('/settings/heylane-page')}
        />
      ) : (
      <div
        className="flex flex-col md:flex-row rounded-2xl border overflow-hidden shadow-xs min-h-[calc(100vh-90px)]"
        style={{
          backgroundColor: '#ECEAE2',
          borderColor: 'var(--cafe-border, #E4E2DA)',
        }}
      >
        {/* Left Vertical Icon Rail (Chats / Status) */}
        <aside
          className="md:w-[68px] shrink-0 border-b md:border-b-0 md:border-r flex md:flex-col items-center justify-between px-2 py-2 md:py-3 gap-2"
          style={{
            backgroundColor: '#FAF9F5',
            borderColor: 'var(--cafe-border, #E6E4DC)',
          }}
        >
          <div className="flex md:flex-col items-center gap-1.5 w-full">
            {[
              {
                id: 'CHAT',
                label: 'Chats',
                icon: MessageSquare,
                badge: totalUnreadCount > 0 ? totalUnreadCount : null,
              },
              { id: 'STATUS', label: 'Status', icon: Radio, badge: null },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  title={tab.label}
                  className={`relative md:w-full px-2 py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
                    active
                      ? 'bg-white shadow-xs border border-stone-200/90 text-stone-900'
                      : 'text-stone-600 hover:bg-stone-200/50'
                  }`}
                >
                  <span className="relative inline-flex items-center justify-center">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.8} />
                    {tab.badge !== null && (
                      <CountBadge count={tab.badge} className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#C93B2B] text-white text-[9px] font-bold flex items-center justify-center leading-none" />
                    )}
                  </span>
                  <span
                    className={`text-[10.5px] leading-none ${
                      active ? 'font-bold text-stone-900' : 'font-medium text-stone-600'
                    }`}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('PROFILE')}
            title={`${businessName} Profile`}
            className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all ${
              activeTab === 'PROFILE'
                ? 'bg-[#143326] text-white border-[#143326]'
                : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
            }`}
          >
            <User className="h-4 w-4" />
          </button>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 flex flex-col">
      {/* TAB 1: CHAT */}
      {activeTab === 'CHAT' && (
        <div className="flex flex-col lg:flex-row flex-1 min-h-[640px]">
          {/* Threads List */}
          <div
            className="w-full lg:w-[328px] xl:w-[348px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r flex flex-col overflow-hidden"
            style={{ borderColor: 'var(--cafe-border, #E6E4DC)' }}
          >
            {/* Header: Lane Chat + Sync + New Chat */}
            <div className="px-4 pt-4 pb-2.5 flex items-center justify-between">
              <h1
                className="text-[19px] font-bold tracking-tight"
                style={{ color: 'var(--cafe-text, #111827)' }}
              >
                Lane Chat
              </h1>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={loadOverview}
                  title="Sync Chats"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:bg-stone-100 transition"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setNewChatOpen(true)}
                  title="New Chat"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-700 hover:bg-stone-100 transition"
                >
                  <Plus className="h-[18px] w-[18px]" />
                </button>
              </div>
            </div>

            {/* Search */}
            <div className="px-4 pb-2.5">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search customers or messages"
                  className="w-full pl-10 pr-3.5 py-2 text-[13px] rounded-xl bg-[#F3F2EE] text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-300"
                />
              </div>
            </div>

            {/* Filter Pills: All / Unread */}
            <div className="px-4 pb-3 flex items-center gap-2 border-b border-stone-100">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'UNREAD', label: 'Unread' },
              ].map((pill) => {
                const isActive = threadFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setThreadFilter(pill.id)}
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--cafe-nav-bg, #143326)',
                            color: 'var(--cafe-nav-text, #FFFFFF)',
                          }
                        : undefined
                    }
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold transition ${
                      isActive
                        ? 'shadow-xs'
                        : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {/* Conversations */}
            <div className="flex-1 overflow-y-auto divide-y divide-stone-100 flex flex-col">
              {filteredThreads.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-[#F3F2EE] flex items-center justify-center text-stone-600 mb-3">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-stone-900">
                    {threadFilter === 'UNREAD' ? 'No unread conversations' : 'No conversations yet'}
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    {threadFilter === 'UNREAD'
                      ? 'All caught up! Switch to All to view every chat.'
                      : 'Start a new chat with a customer or guest'}
                  </p>
                  {threadFilter === 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setNewChatOpen(true)}
                      style={{
                        backgroundColor: 'var(--cafe-nav-bg, #143326)',
                        color: 'var(--cafe-nav-text, #FFFFFF)',
                      }}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold hover:opacity-95 transition"
                    >
                      <Plus className="h-3.5 w-3.5" /> Start Chat
                    </button>
                  )}
                </div>
              ) : (
                filteredThreads.map((thread) => {
                  const isSelected = activeThread?.id === thread.id;
                  const tone = getAvatarTone(thread.customerName || '');
                  const unread = Number(thread.unreadCount || 0);
                  return (
                    <button
                      key={thread.id}
                      type="button"
                      onClick={() => setSelectedThreadId(thread.id)}
                      className={`w-full text-left px-4 py-3 transition-colors flex items-center gap-3 ${
                        isSelected ? 'bg-[#F4F3EE]' : 'bg-white hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <div
                        className="h-11 w-11 rounded-full font-semibold text-[13px] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: tone.bg, color: tone.text }}
                      >
                        {getInitials(thread.customerName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-stone-900 truncate">
                            {thread.customerName || 'Guest'}
                          </span>
                          <span className="text-[11px] text-stone-500 shrink-0">
                            {formatThreadTime(thread.updatedAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span className="text-[12.5px] text-stone-500 truncate">
                            {thread.lastMessage || 'No messages yet'}
                          </span>
                          {unread > 0 && (
                            <CountBadge count={unread} className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#C93B2B] text-white text-[10px] font-bold flex items-center justify-center shrink-0" />
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Conversation / Empty State */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-[#ECEAE2]">
            {!activeThread ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
                <div className="w-14 h-14 rounded-full bg-white shadow-xs flex items-center justify-center mb-4">
                  <MessageSquare className="h-6 w-6 text-stone-700" strokeWidth={1.8} />
                </div>
                <h2 className="text-lg font-bold text-stone-900 tracking-tight">Lane Chat</h2>
                <p className="text-[13px] text-stone-600 mt-1.5 max-w-sm leading-relaxed">
                  Message customers directly, send booking or order updates, and share offers in real time. Select a conversation or start a new chat.
                </p>
              </div>
            ) : (
              <>
                <div className="px-5 py-3 bg-white border-b border-stone-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-10 w-10 rounded-full font-semibold text-xs flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: getAvatarTone(activeThread.customerName || '').bg,
                        color: getAvatarTone(activeThread.customerName || '').text,
                      }}
                    >
                      {getInitials(activeThread.customerName)}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-stone-900">
                        {activeThread.customerName}
                      </h3>
                      <div className="flex items-center gap-2 text-[11px] text-stone-500">
                        {activeThread.customerPhone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {activeThread.customerPhone}
                          </span>
                        )}
                        <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-700 font-semibold">
                          {activeThread.channel || 'LANE_CHAT'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 p-5 space-y-2.5 overflow-y-auto bg-[#ECEAE2]">
                  {(activeThread.messages || []).length === 0 ? (
                    <div className="text-center text-xs text-stone-500 py-10">
                      No messages in this thread yet. Say hello below!
                    </div>
                  ) : (
                    activeThread.messages.map((m) => {
                      const isBiz = m.sender === 'BUSINESS';
                      return (
                        <div key={m.id} className={`flex ${isBiz ? 'justify-end' : 'justify-start'}`}>
                          <div
                            style={
                              isBiz
                                ? {
                                    backgroundColor: 'var(--cafe-nav-bg, #143326)',
                                    color: 'var(--cafe-nav-text, #FFFFFF)',
                                  }
                                : undefined
                            }
                            className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-[13px] shadow-xs ${
                              isBiz
                                ? 'rounded-br-sm'
                                : 'bg-white text-stone-900 border border-stone-200/70 rounded-bl-sm'
                            }`}
                          >
                            <div className="leading-relaxed whitespace-pre-wrap">{m.text}</div>
                            <div
                              className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                                isBiz ? 'text-white/75' : 'text-stone-400'
                              }`}
                            >
                              <span>
                                {m.createdAt
                                  ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                  : ''}
                              </span>
                              {isBiz && (
                                m.seen ? (
                                  <CheckCheck className="h-3.5 w-3.5 text-sky-300" title="Seen" />
                                ) : (
                                  <Check className="h-3.5 w-3.5 opacity-80" title="Sent" />
                                )
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Quick Templates */}
                <div className="px-4 py-2 bg-white/90 border-t border-stone-200 flex items-center gap-2 overflow-x-auto">
                  {[
                    'Thank you for visiting us! We hope you had a great experience.',
                    'Your order / booking is confirmed and ready.',
                    'Special 10% loyalty discount is active for your next visit!',
                  ].map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setMessageText(tpl)}
                      className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-full bg-[#F3F2EE] text-stone-700 hover:bg-stone-200 transition"
                    >
                      {tpl.slice(0, 38)}...
                    </button>
                  ))}
                </div>

                {/* Composer */}
                <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-stone-200 flex items-center gap-2.5">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2.5 text-[13px] rounded-full border border-stone-200 bg-[#F3F2EE] text-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-300"
                  />
                  <button
                    type="submit"
                    disabled={sending || !messageText.trim()}
                    style={{
                      backgroundColor: 'var(--cafe-nav-bg, #143326)',
                      color: 'var(--cafe-nav-text, #FFFFFF)',
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold disabled:opacity-50 shadow-xs hover:opacity-95 transition"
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

      {activeTab === 'STATUS' && statusPanel}

      {activeTab === 'PROFILE' && profilePanel}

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
