import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  MessageSquare,
  Send,
  User,
  Phone,
  BedDouble,
  MapPin,
  Wifi,
  Sparkles,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Search,
  Settings,
  Coffee,
  Car,
  Luggage,
  Receipt,
  Check,
  CheckCheck,
  ShieldCheck,
  Smartphone,
  ExternalLink,
  ChevronRight,
  Info,
  Calendar,
  RotateCcw
} from 'lucide-react';
import HotelNavHeader from '../components/HotelNavHeader';
import { hotelApi } from '../api/hotelApi';
import { useHotelRealtime, hotelRealtimeBus, HOTEL_EVENTS } from '../hooks/useHotelRealtime';

export default function HotelInboxPage({ initialTab = 'messages' }) {
  const location = useLocation();
  const normalizedInitial = (initialTab === 'auto_replies' || location.pathname.includes('auto-replies'))
    ? 'auto-replies'
    : 'messages';

  const [activeTab, setActiveTab] = useState(normalizedInitial); // 'messages' | 'auto-replies'
  const [threads, setThreads] = useState([]);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [messagesMap, setMessagesMap] = useState({});
  const [inputText, setInputText] = useState('');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto-scroll chat to bottom
  const chatBottomRef = useRef(null);

  // 3 Auto-Messages Templates (M14 Specifications)
  const [autoTemplates, setAutoTemplates] = useState({
    bookingConfirmed: {
      active: true,
      channel: 'App Notification & WhatsApp',
      content: 'Your booking at {hotel_name} is confirmed, {guest_name}. Hotel address: {hotel_address}. Contact the front desk if you need help before arrival.'
    },
    checkedIn: {
      active: true,
      channel: 'In-App Message & SMS',
      content: 'Welcome to Room #{room_number}, {guest_name}. Please contact the front desk for Wi-Fi details or help during your stay.'
    },
    checkedOut: {
      active: true,
      channel: 'In-App Message & WhatsApp',
      content: 'Thank you for staying with us at {hotel_name}, {guest_name}! Here is your digital tax invoice: {invoice_link}. Please share your review to help us serve you better: {review_link}'
    }
  });

  const [previewTab, setPreviewTab] = useState('bookingConfirmed');
  const [hotelProperty, setHotelProperty] = useState(null);

  useEffect(() => {
    let active = true;
    hotelApi.getProperties().then(properties => {
      if (!active) return;
      const selectedId = localStorage.getItem('klyro_selected_hotel_property_id');
      setHotelProperty(properties?.find(property => property.id === selectedId) || properties?.[0] || null);
    }).catch(() => { if (active) setHotelProperty(null); });
    return () => { active = false; };
  }, []);

  // Sync tab with route changes
  useEffect(() => {
    if (location.pathname.includes('auto-replies')) {
      setActiveTab('auto-replies');
    } else if (location.pathname.includes('messages')) {
      setActiveTab('messages');
    }
  }, [location.pathname]);

  // Load threads from API with safe fallback
  useEffect(() => {
    async function loadThreads() {
      setLoading(true);
      try {
        const res = await hotelApi.getInboxThreads();
        const list = Array.isArray(res) ? res : (res?.data || []);
        {
          // Normalize API data to UI structure
          const formatted = list.map((t, idx) => ({
            id: t.id || `t-${idx}`,
            guestName: t.guestName || 'Guest',
            guestPhone: t.guestPhone || '',
            roomNumber: t.roomNumber || '',
            roomType: t.roomType || '',
            floor: t.floor ?? '',
            bookingId: t.bookingId || '',
            status: t.status || '',
            checkIn: t.checkIn || '',
            checkOut: t.checkOut || '',
            lastMessage: t.lastMessage || '',
            unreadCount: t.unreadCount ?? 0,
            updatedAt: t.updatedAt ? new Date(t.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
          }));
          setThreads(formatted);
          if (!activeThreadId || !formatted.find(f => f.id === activeThreadId)) {
            setActiveThreadId(formatted[0]?.id || null);
          }

          // If messages were included
          const newMap = {};
          list.forEach((t) => {
            if (t.messages && Array.isArray(t.messages)) {
              newMap[t.id] = t.messages.map((m) => ({
                id: m.id,
                sender: m.senderType || 'HOTEL',
                text: m.message || m.text,
                time: m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
                status: 'READ'
              }));
            }
          });
          setMessagesMap(newMap);
        }
      } catch (e) {
        setError(e?.message || 'Inbox could not be loaded.');
      } finally {
        setLoading(false);
      }
    }
    loadThreads();
  }, []);

  // Real-time chat listener via WebSocket / SSE bus
  useHotelRealtime(HOTEL_EVENTS.CHAT_MESSAGE, (payload) => {
    if (activeThreadId && payload?.text) {
      setMessagesMap(prev => ({
        ...prev,
        [activeThreadId]: [
          ...(prev[activeThreadId] || []),
          {
            id: `m-${Date.now()}`,
            sender: 'GUEST',
            text: payload.text,
            time: 'Just now',
            status: 'READ'
          }
        ]
      }));
      setThreads(prev => prev.map(t =>
        t.id === activeThreadId ? { ...t, lastMessage: payload.text, updatedAt: 'Just now' } : t
      ));
    }
  });

  // Scroll to bottom whenever messages update
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesMap, activeThreadId]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || !activeThreadId) return;
    const hasEmptyFallback = !hotelProperty?.name || !hotelProperty?.addressLine1 || !hotelProperty?.city;
    const msgText = inputText.trim();
    const unresolved = ['{hotel_name}', '{hotel_address}', '{wifi_network}', '{wifi_password}', '{room_number}', '{guest_name}'].filter((tag) => msgText.includes(tag));
    if (unresolved.length > 0) {
      setError(`Cannot send unresolved placeholder(s): ${unresolved.join(', ')}. ${hasEmptyFallback ? 'Complete your Business Profile first.' : 'Replace the tag before sending.'}`);
      return;
    }
    const newMsg = {
      id: `m-${Date.now()}`,
      sender: 'HOTEL',
      text: msgText,
      time: 'Just now',
      status: 'SENT'
    };

    try {
      await hotelApi.sendInboxMessage({
        threadId: activeThreadId,
        message: msgText,
        isAutoReply: false
      });
      setMessagesMap(prev => ({
        ...prev,
        [activeThreadId]: [...(prev[activeThreadId] || []), newMsg]
      }));
      setThreads(prev => prev.map(t =>
        t.id === activeThreadId ? { ...t, lastMessage: msgText, unreadCount: 0, updatedAt: 'Just now' } : t
      ));
      setInputText('');
      showToast('Message sent.');
    } catch (err) {
      setError(err?.message || 'Message could not be sent.');
    }
  };

  // Quick action insert helpers
  const handleInsertSnippet = (snippet) => {
    let text = snippet;
    const hotelAddress = [hotelProperty?.addressLine1, hotelProperty?.addressLine2, hotelProperty?.city, hotelProperty?.state, hotelProperty?.postalCode].filter(Boolean).join(', ');
    if (text.includes('{hotel_address}')) {
      if (!hotelAddress) {
        setError('Property address is missing in Business Profile. Complete it before inserting location.');
        return;
      }
      text = text.replace(/{hotel_address}/g, hotelAddress);
    }
    if (text.includes('{hotel_name}')) {
      if (!hotelProperty?.name) {
        setError('Property name is missing in Business Profile.');
        return;
      }
      text = text.replace(/{hotel_name}/g, hotelProperty.name);
    }
    if (text.includes('{wifi_network}') || text.includes('{wifi_password}')) {
      if (!hotelProperty?.wifiSsid) {
        setError('Wi-Fi network details are not configured in Business Profile.');
        return;
      }
      text = text
        .replace(/{wifi_network}/g, hotelProperty.wifiSsid)
        .replace(/{wifi_password}/g, hotelProperty.wifiPassword || 'Ask Front Desk');
    }
    setError('');
    setInputText(text);
  };

  // Insert variable into template
  const insertVariable = (key, tag) => {
    setAutoTemplates(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        content: prev[key].content + ` ${tag}`
      }
    }));
  };

  // Filtered threads list
  const filteredThreads = useMemo(() => {
    if (!search.trim()) return threads;
    const q = search.toLowerCase();
    return threads.filter(t =>
      (t.guestName || '').toLowerCase().includes(q) ||
      (t.roomNumber || '').toLowerCase().includes(q) ||
      (t.guestPhone || '').toLowerCase().includes(q) ||
      (t.lastMessage || '').toLowerCase().includes(q)
    );
  }, [threads, search]);

  const activeThread = threads.find(t => t.id === activeThreadId) || threads[0];
  const activeMessages = activeThreadId ? (messagesMap[activeThreadId] || []) : [];

  const getPreviewDetails = () => {
    const template = autoTemplates[previewTab]?.content || '';
    const hotelAddress = [hotelProperty?.addressLine1, hotelProperty?.addressLine2, hotelProperty?.city, hotelProperty?.state, hotelProperty?.postalCode].filter(Boolean).join(', ');
    const rendered = template
      .replace(/{guest_name}/g, activeThread?.guestName || '{guest_name}')
      .replace(/{room_number}/g, activeThread?.roomNumber || '{room_number}')
      .replace(/{hotel_name}/g, hotelProperty?.name || '{hotel_name}')
      .replace(/{hotel_address}/g, hotelAddress || '{hotel_address}')
      .replace(/{wifi_network}/g, hotelProperty?.wifiSsid || '{wifi_network}')
      .replace(/{wifi_password}/g, hotelProperty?.wifiPassword || '{wifi_password}');
    const missingFields = [];
    if (rendered.includes('{hotel_name}')) missingFields.push('Hotel Name');
    if (rendered.includes('{hotel_address}')) missingFields.push('Hotel Address / City');
    if (rendered.includes('{wifi_network}') || rendered.includes('{wifi_password}')) missingFields.push('Wi-Fi Settings');
    return { rendered, missingFields, hotelAddress };
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800">{error}</div>}
      <HotelNavHeader
        title="Guest Inbox & Live Communications"
        subtitle="Two-way real-time messaging with mobile guests, auto-replies, and stay context."
        actionSlot={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('messages')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'messages'
                  ? 'bg-teal-500 text-slate-950 shadow-md font-black'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Live Chat</span>
              {threads.reduce((acc, t) => acc + (t.unreadCount || 0), 0) > 0 && (
                <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center font-bold">
                  {threads.reduce((acc, t) => acc + (t.unreadCount || 0), 0)}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('auto-replies')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'auto-replies'
                  ? 'bg-teal-500 text-slate-950 shadow-md font-black'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto-Messages (3)</span>
            </button>
          </div>
        }
      />

      <main className="owner-page-container flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full space-y-4">
        {toast && (
          <div className="p-3.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center justify-between shadow-sm animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{toast}</span>
            </div>
            <button onClick={() => setToast('')} className="text-xs text-emerald-700 hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: LIVE CHAT */}
        {activeTab === 'messages' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[640px] h-[calc(100vh-250px)]">
            {/* COLUMN 1: Threads List (4 cols) */}
            <div className="md:col-span-4 border-r border-slate-200 flex flex-col h-full bg-slate-50/60">
              {/* Search Bar */}
              <div className="p-3.5 border-b border-slate-200 bg-white">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search guest, room #, phone..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              {/* Thread Items */}
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {filteredThreads.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    No conversations match your search.
                  </div>
                ) : (
                  filteredThreads.map((t) => {
                    const isSelected = activeThreadId === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => {
                          setActiveThreadId(t.id);
                          // mark as read
                          setThreads(prev => prev.map(item => item.id === t.id ? { ...item, unreadCount: 0 } : item));
                        }}
                        className={`w-full text-left p-3.5 flex items-start gap-3 transition-colors ${
                          isSelected
                            ? 'bg-teal-50/80 border-l-4 border-teal-600 shadow-xs'
                            : 'hover:bg-slate-100/70'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-xs ${
                            isSelected ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {(t.guestName || 'G').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          {t.status === 'IN_HOUSE' && (
                            <span className="w-3 h-3 rounded-full bg-emerald-500 border-2 border-white absolute -bottom-0.5 -right-0.5" title="In-House Guest" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-black text-xs text-slate-900 truncate">{t.guestName}</span>
                            <span className="text-[10px] text-slate-400 font-medium shrink-0 ml-1">{t.updatedAt}</span>
                          </div>

                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200">
                              Room #{t.roomNumber}
                            </span>
                            <span className="text-[10px] text-slate-400 truncate">{t.roomType}</span>
                            {t.unreadCount > 0 && (
                              <CountBadge count={t.unreadCount} className="ml-auto w-4 h-4 rounded-full bg-teal-600 text-white font-black text-[9px] flex items-center justify-center shrink-0" />
                            )}
                          </div>

                          <p className="text-[11px] text-slate-500 truncate mt-1 font-medium">{t.lastMessage}</p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* COLUMN 2: Active Chat Messages (5 cols) */}
            <div className="md:col-span-5 flex flex-col h-full bg-white border-r border-slate-200">
              {activeThread ? (
                <>
                  {/* Chat Header */}
                  <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-white shadow-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-sm text-slate-900 truncate">{activeThread.guestName}</h4>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {activeThread.status === 'IN_HOUSE' ? 'In-House' : 'Confirmed'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="font-semibold text-teal-800">Room #{activeThread.roomNumber}</span>
                        <span>•</span>
                        <span>{activeThread.guestPhone}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <a
                        href={`tel:${activeThread.guestPhone}`}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                        title="Call Guest"
                      >
                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      </a>
                    </div>
                  </div>

                  {/* Messages Bubble History */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/30">
                    <div className="text-center my-2">
                      <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                        Stay: {activeThread.checkIn} — {activeThread.checkOut}
                      </span>
                    </div>

                    {activeMessages.map((m) => {
                      const isHotel = m.sender === 'HOTEL';
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${isHotel ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[82%] rounded-2xl p-3 text-xs leading-relaxed ${
                              isHotel
                                ? 'bg-teal-700 text-white rounded-tr-none shadow-sm'
                                : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-xs'
                            }`}
                          >
                            <p className="font-medium whitespace-pre-wrap">{m.text}</p>
                            <div className={`flex items-center justify-end gap-1 text-[9px] mt-1.5 ${
                              isHotel ? 'text-teal-200' : 'text-slate-400'
                            }`}>
                              <span>{m.time}</span>
                              {isHotel && (
                                <CheckCheck className="w-3 h-3 text-teal-300" />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={chatBottomRef} />
                  </div>

                  {/* Quick Action Snippets Bar */}
                  <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                    <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">Quick Send:</span>
                    <button
                      onClick={() => handleInsertSnippet('Hotel location: {hotel_address}')}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 transition"
                    >
                      <Compass className="w-3 h-3 text-blue-600" />
                      <span>Location</span>
                    </button>
                    <button
                      onClick={() => handleInsertSnippet('Guest Wi-Fi: {wifi_network}, Password: {wifi_password}')}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 transition"
                    >
                      <Wifi className="w-3 h-3 text-emerald-600" />
                      <span>Wi-Fi</span>
                    </button>
                    <button
                      onClick={() => handleInsertSnippet('Breakfast is served daily. Please contact the front desk for dining timings.')}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 transition"
                    >
                      <Coffee className="w-3 h-3 text-amber-600" />
                      <span>Breakfast</span>
                    </button>
                    <button
                      onClick={() => handleInsertSnippet(`Local taxi & airport transfers${hotelProperty?.city ? ` in ${hotelProperty.city}` : ''} can be booked at the front desk.`)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 transition"
                    >
                      <Car className="w-3 h-3 text-purple-600" />
                      <span>Taxi</span>
                    </button>
                  </div>

                  {/* Input & Send Area */}
                  <div className="p-3 border-t border-slate-200 bg-white flex gap-2">
                    <input
                      type="text"
                      placeholder="Type a message or use quick send buttons above..."
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      className="flex-1 text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50 focus:bg-white"
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={!inputText.trim()}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm transition-all"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-400 text-center">
                  <MessageSquare className="w-12 h-12 text-slate-300 stroke-[1.5] mb-2" />
                  <p className="text-xs font-semibold">Select a guest conversation on the left to start chatting</p>
                </div>
              )}
            </div>

            {/* COLUMN 3: Guest Profile & Stay Dossier (3 cols) */}
            <div className="md:col-span-3 p-4 bg-slate-50/70 flex flex-col space-y-4 text-xs overflow-y-auto">
              {activeThread ? (
                <>
                  {/* Guest Header Card */}
                  <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 font-black text-sm flex items-center justify-center shrink-0">
                        {(activeThread.guestName || 'G').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-black text-slate-900 text-sm truncate">{activeThread.guestName}</h3>
                        <p className="text-slate-500 text-[11px] font-mono">{activeThread.guestPhone}</p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Room Unit</span>
                        <span className="font-black text-slate-900">Room #{activeThread.roomNumber} (Floor {activeThread.floor})</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Category</span>
                        <span className="font-bold text-teal-800 truncate max-w-[130px]">{activeThread.roomType}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Booking Ref</span>
                        <span className="font-mono font-bold text-slate-700">{activeThread.bookingId}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Status</span>
                        <span className="font-black px-1.5 py-0.2 rounded bg-teal-50 text-teal-700 text-[10px]">
                          {activeThread.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Operational Quick Links */}
                  <div className="space-y-2">
                    <span className="text-[10px] uppercase font-black text-slate-400 block tracking-wider">
                      Front Desk Dossier
                    </span>

                    <Link
                      to={`/hotel/bookings/${activeThread.bookingId}/grc`}
                      className="flex items-center justify-between p-3 rounded-xl bg-white hover:bg-teal-50 border border-slate-200 text-slate-800 font-bold text-[11px] transition group shadow-xs"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-teal-600" />
                        <span>Digital GRC Card</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </Link>

                    <Link
                      to={`/hotel/bookings/${activeThread.bookingId}/folio`}
                      className="flex items-center justify-between p-3 rounded-xl bg-white hover:bg-teal-50 border border-slate-200 text-slate-800 font-bold text-[11px] transition group shadow-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-emerald-600" />
                        <span>Guest Folio & Billing</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </Link>

                    <Link
                      to="/hotel/kyc-compliance/verifications"
                      className="flex items-center justify-between p-3 rounded-xl bg-white hover:bg-teal-50 border border-slate-200 text-slate-800 font-bold text-[11px] transition group shadow-xs"
                    >
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-blue-600" />
                        <span>e-KYC & ID Proofs</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>

                  {/* House Rules & Amenities Checklist */}
                  <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-2">
                    <span className="text-[10px] uppercase font-black text-slate-400 block tracking-wider">
                      Stay Policies
                    </span>
                    <div className="space-y-1 text-[11px] text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Check-In: 12:00 PM • Check-Out: 11:00 AM</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Local IDs accepted with photo proof</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Free Wi-Fi & 24/7 Front Desk desk</span>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        )}

        {/* TAB 2: AUTO-REPLIES & LIFECYCLE TRIGGERS */}
        {activeTab === 'auto-replies' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 Cols: Trigger Template Editors */}
            <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-700">
                    Module 14: Lifecycle Automation
                  </span>
                  <span className="text-xs font-semibold text-slate-400">• 3 Automated Triggers</span>
                </div>
                <h3 className="font-black text-lg text-slate-900 mt-1">Automated Guest Lifecycle Messages</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pre-configured messages automatically delivered to User Booking App and WhatsApp on reservation state milestones.
                </p>
              </div>

              {/* Trigger 1: Booking Confirmed */}
              <div className={`p-4 rounded-2xl border transition-all space-y-3 ${
                previewTab === 'bookingConfirmed' ? 'border-teal-500 bg-teal-50/20 ring-1 ring-teal-400' : 'border-slate-200 bg-slate-50'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-teal-600 text-white font-black text-xs flex items-center justify-center">1</span>
                    <span className="font-black text-sm text-slate-900">Booking Confirmed Trigger</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPreviewTab('bookingConfirmed')}
                      className="text-[10px] font-bold text-teal-700 hover:underline"
                    >
                      Preview on Phone
                    </button>
                    <span className="text-[10px] font-bold text-teal-800 bg-teal-100/70 px-2 py-0.5 rounded-md">
                      Directions + KYC Link
                    </span>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={autoTemplates.bookingConfirmed.content}
                  onChange={(e) => setAutoTemplates({
                    ...autoTemplates,
                    bookingConfirmed: { ...autoTemplates.bookingConfirmed, content: e.target.value }
                  })}
                  className="w-full p-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 text-xs font-medium"
                />

                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className="font-bold text-slate-400">Insert tag:</span>
                  {['{guest_name}', '{hotel_name}', '{kyc_link}'].map(tag => (
                    <button
                      key={tag}
                      onClick={() => insertVariable('bookingConfirmed', tag)}
                      className="px-2 py-0.5 bg-white border border-slate-200 text-slate-700 rounded hover:bg-slate-100 font-mono"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Trigger 2: Checked In */}
              <div className={`p-4 rounded-2xl border transition-all space-y-3 ${
                previewTab === 'checkedIn' ? 'border-teal-500 bg-teal-50/20 ring-1 ring-teal-400' : 'border-slate-200 bg-slate-50'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-teal-600 text-white font-black text-xs flex items-center justify-center">2</span>
                    <span className="font-black text-sm text-slate-900">Checked In Trigger</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPreviewTab('checkedIn')}
                      className="text-[10px] font-bold text-teal-700 hover:underline"
                    >
                      Preview on Phone
                    </button>
                    <span className="text-[10px] font-bold text-teal-800 bg-teal-100/70 px-2 py-0.5 rounded-md">
                      Room No + Wi-Fi
                    </span>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={autoTemplates.checkedIn.content}
                  onChange={(e) => setAutoTemplates({
                    ...autoTemplates,
                    checkedIn: { ...autoTemplates.checkedIn, content: e.target.value }
                  })}
                  className="w-full p-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 text-xs font-medium"
                />

                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className="font-bold text-slate-400">Insert tag:</span>
                  {['{room_number}', '{wifi_network}', '{wifi_password}'].map(tag => (
                    <button
                      key={tag}
                      onClick={() => insertVariable('checkedIn', tag)}
                      className="px-2 py-0.5 bg-white border border-slate-200 text-slate-700 rounded hover:bg-slate-100 font-mono"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Trigger 3: Checked Out */}
              <div className={`p-4 rounded-2xl border transition-all space-y-3 ${
                previewTab === 'checkedOut' ? 'border-teal-500 bg-teal-50/20 ring-1 ring-teal-400' : 'border-slate-200 bg-slate-50'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-teal-600 text-white font-black text-xs flex items-center justify-center">3</span>
                    <span className="font-black text-sm text-slate-900">Checked Out Trigger</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPreviewTab('checkedOut')}
                      className="text-[10px] font-bold text-teal-700 hover:underline"
                    >
                      Preview on Phone
                    </button>
                    <span className="text-[10px] font-bold text-teal-800 bg-teal-100/70 px-2 py-0.5 rounded-md">
                      Invoice Link + Review
                    </span>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={autoTemplates.checkedOut.content}
                  onChange={(e) => setAutoTemplates({
                    ...autoTemplates,
                    checkedOut: { ...autoTemplates.checkedOut, content: e.target.value }
                  })}
                  className="w-full p-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 text-xs font-medium"
                />

                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className="font-bold text-slate-400">Insert tag:</span>
                  {['{guest_name}', '{hotel_name}', '{invoice_link}', '{review_link}'].map(tag => (
                    <button
                      key={tag}
                      onClick={() => insertVariable('checkedOut', tag)}
                      className="px-2 py-0.5 bg-white border border-slate-200 text-slate-700 rounded hover:bg-slate-100 font-mono"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <p className="text-xs text-slate-600">Template preview only. Automatic messages are not configured.</p>
              </div>
            </div>

            {/* Right 5 Cols: Smartphone Live Mockup Preview */}
            <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-black text-sm text-slate-900">Guest Smartphone Preview</h4>
                  <p className="text-[11px] text-slate-500">Live preview of notification delivered to guest app</p>
                </div>
                <div className="flex gap-1 bg-slate-100 p-1 rounded-xl text-[10px] font-bold">
                  {['bookingConfirmed', 'checkedIn', 'checkedOut'].map((key, i) => (
                    <button
                      key={key}
                      onClick={() => setPreviewTab(key)}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        previewTab === key ? 'bg-white text-slate-900 shadow-xs font-black' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      #{i + 1}
                    </button>
                  ))}
                </div>
              </div>

              {/* Smartphone Frame */}
              <div className="mx-auto max-w-[280px] bg-slate-900 rounded-[36px] p-3 shadow-2xl border-4 border-slate-800">
                {/* Speaker notch */}
                <div className="w-20 h-3 bg-slate-800 rounded-full mx-auto mb-2" />

                {/* Simulated Screen */}
                <div className="bg-slate-50 rounded-[24px] p-3 min-h-[380px] flex flex-col justify-between text-xs">
                  {/* Status Bar */}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold px-1 border-b border-slate-200/60 pb-1.5">
                    <span>9:41 AM</span>
                    <div className="flex items-center gap-1">
                      <Wifi className="w-3 h-3 text-slate-600" />
                      <span>5G</span>
                    </div>
                  </div>

                  {/* App Header */}
                  <div className="p-2 bg-white rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-2 my-2">
                    <div className="w-7 h-7 rounded-lg bg-teal-600 text-white font-black text-[10px] flex items-center justify-center">
                      {(hotelProperty?.name || 'HT').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'HT'}
                    </div>
                    <div className="min-w-0">
                      <h5 className="font-black text-[11px] text-slate-900 leading-tight truncate">{hotelProperty?.name || 'Business Profile Not Set'}</h5>
                      <span className="text-[9px] text-teal-700 font-bold truncate block">
                        {[hotelProperty?.city, hotelProperty?.state].filter(Boolean).join(', ') || 'Location not configured'}
                      </span>
                    </div>
                  </div>

                  {/* Missing Business Profile Warning */}
                  {(() => {
                    const previewInfo = getPreviewDetails();
                    return (
                      <>
                        {previewInfo.missingFields.length > 0 && (
                          <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-2 text-[10px] text-amber-900 mb-2">
                            <strong>Missing Business Profile info:</strong> {previewInfo.missingFields.join(', ')}.{' '}
                            <Link to="/settings/business" className="underline font-bold">
                              Update Business Profile
                            </Link>
                          </div>
                        )}
                        <div className="flex-1 flex flex-col justify-end py-2">
                          <div className="bg-white border border-teal-200 rounded-2xl p-3 shadow-xs space-y-1 text-slate-800 text-[11px] leading-relaxed">
                            <div className="flex items-center gap-1 text-[9px] font-black text-teal-700 uppercase">
                              <Sparkles className="w-2.5 h-2.5" />
                              <span>
                                {previewTab === 'bookingConfirmed' ? 'Confirmation Alert' : previewTab === 'checkedIn' ? 'Check-In Welcome' : 'Departure & Invoice'}
                              </span>
                            </div>
                            <p className="font-medium whitespace-pre-wrap">{previewInfo.rendered}</p>
                            <span className="text-[9px] text-slate-400 block text-right mt-1">Just now</span>
                          </div>
                        </div>
                      </>
                    );
                  })()}

                  {/* Reply bar mock */}
                  <div className="p-2 bg-white rounded-xl border border-slate-200 text-slate-400 text-[10px] flex items-center justify-between">
                    <span>Reply to hotel front desk...</span>
                    <Send className="w-3 h-3 text-teal-600" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
