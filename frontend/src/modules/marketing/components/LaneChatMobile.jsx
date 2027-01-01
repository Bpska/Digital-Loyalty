import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, Camera, Check, CheckCheck, ChevronRight, CircleDashed, MessageCircle, MessageSquarePlus,
  Phone, Search, SendHorizontal, Store, UserRound, X, Zap,
} from 'lucide-react';
import { getImageUrl } from '@/core/api/httpClient';

const QUICK_REPLIES = [
  'Thank you for visiting us! We hope you had a great experience.',
  'Your order / booking is confirmed and ready.',
  'Special 10% loyalty discount is active for your next visit!',
];
const AVATARS = ['bg-[#DCEFE4] text-[#14532D]', 'bg-[#FBEBD0] text-[#7C4A03]', 'bg-[#DDEAFB] text-[#1E3A8A]', 'bg-[#FBE0E4] text-[#881337]', 'bg-[#E6E4DE] text-[#292524]'];
const BRAND = 'bg-[var(--cafe-nav-bg,#143326)] text-[var(--cafe-nav-text,#ffffff)]';
// The page theme restyles bare buttons and headings, so sizes and colours here are explicit.
const ICON_BUTTON = 'grid h-11 w-11 !min-h-11 shrink-0 place-items-center rounded-full active:bg-black/10';

const avatarTone = (name = '') => AVATARS[[...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % AVATARS.length];
const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'G';
const clock = (iso) => (iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');
const dayLabel = (iso) => {
  const date = new Date(iso);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
};
const listTime = (iso) => (!iso ? '' : dayLabel(iso) === 'Today' ? clock(iso) : dayLabel(iso) === 'Yesterday' ? 'Yesterday' : new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short' }));

function Avatar({ name, size = 'h-[52px] w-[52px] text-base' }) {
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-semibold ${size} ${avatarTone(name)}`}>{initials(name)}</span>;
}

function Ticks({ seen }) {
  return seen ? <CheckCheck aria-label="Seen" className="h-4 w-4 shrink-0 text-[#2E90FA]" /> : <Check aria-label="Sent" className="h-4 w-4 shrink-0 text-[#78716C]" />;
}

function ThreadRow({ thread, onOpen }) {
  const unread = Number(thread.unreadCount || 0);
  const last = thread.messages?.at(-1);
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 pl-4 text-left active:bg-[#F5F4F0]">
        <Avatar name={thread.customerName} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 border-b border-[#EDEBE5] py-3 pr-4">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate text-[16px] font-semibold text-[#1C1917]">{thread.customerName || 'Guest'}</span>
            <span className={`shrink-0 text-xs tabular-nums ${unread ? 'font-semibold text-[#15803D]' : 'text-[#78716C]'}`}>{listTime(thread.updatedAt)}</span>
          </span>
          <span className="flex items-center gap-1.5">
            {last?.sender === 'BUSINESS' && <Ticks seen={last.seen} />}
            {last?.type === 'image' && <Camera className="h-4 w-4 shrink-0 text-[#78716C]" />}
            <span className={`min-w-0 flex-1 truncate text-sm ${unread ? 'font-medium text-[#1C1917]' : 'text-[#6B665F]'}`}>{thread.lastMessage || 'No messages yet'}</span>
            {unread > 0 && <span aria-label={`${unread} unread`} className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-[#15803D] px-1.5 text-[11px] font-bold text-[#ffffff]">{unread}</span>}
          </span>
        </span>
      </button>
    </li>
  );
}

function Conversation({ thread, messageText, setMessageText, onSend, sending, onBack }) {
  const [showReplies, setShowReplies] = useState(false);
  const list = useRef(null);
  const messages = thread.messages || [];

  // Keep the newest message in view.
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [thread.id, messages.length]);

  return (
    <>
      <header className={`flex shrink-0 items-center gap-2 px-1 py-2 ${BRAND}`}>
        <button type="button" onClick={onBack} aria-label="Back to chats" className={ICON_BUTTON}><ArrowLeft className="h-6 w-6" /></button>
        <Avatar name={thread.customerName} size="h-10 w-10 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-semibold leading-tight">{thread.customerName || 'Guest'}</p>
          <p className="truncate text-xs opacity-75">{thread.customerPhone || 'Lane Chat customer'}</p>
        </div>
        {thread.customerPhone && <a href={`tel:${thread.customerPhone}`} aria-label={`Call ${thread.customerName}`} className={ICON_BUTTON}><Phone className="h-5 w-5" /></a>}
      </header>

      <div ref={list} className="min-h-0 flex-1 overflow-y-auto bg-[#F1EEE6] px-3 py-2">
        {!messages.length && <p className="mx-auto mt-8 w-fit rounded-full bg-[#ffffff] px-4 py-2 text-xs text-[#6B665F]">Say hello to start the conversation.</p>}
        {messages.map((message, index) => {
          const mine = message.sender === 'BUSINESS';
          const previous = messages[index - 1];
          const newDay = !previous || dayLabel(previous.createdAt) !== dayLabel(message.createdAt);
          const firstOfGroup = newDay || previous.sender !== message.sender;
          return (
            <React.Fragment key={message.id}>
              {newDay && <p className="my-3 flex justify-center"><span className="rounded-full bg-[#ffffff] px-3 py-1 text-[11px] font-semibold text-[#57534E] shadow-sm">{dayLabel(message.createdAt)}</span></p>}
              <div className={`flex ${mine ? 'justify-end' : 'justify-start'} ${firstOfGroup ? 'mt-2.5' : 'mt-0.5'}`}>
                <div className={`max-w-[82%] rounded-2xl px-3 py-2 text-[15px] leading-snug text-[#1C1917] shadow-[0_1px_1px_rgba(28,25,23,0.10)] ${mine ? `bg-[#D7F2E0] ${firstOfGroup ? 'rounded-tr-[4px]' : ''}` : `bg-[#ffffff] ${firstOfGroup ? 'rounded-tl-[4px]' : ''}`}`}>
                  {message.type === 'image' && message.metadata?.imageUrl && <img src={getImageUrl(message.metadata.imageUrl)} alt={message.text || 'Photo'} className="mb-1.5 max-h-64 w-full rounded-xl object-cover" />}
                  <span className="whitespace-pre-wrap break-words">{message.text}</span>
                  <span className="float-right ml-2 mt-1.5 flex items-center gap-1 text-[11px] leading-none tabular-nums text-[#78716C]">{clock(message.createdAt)}{mine && <Ticks seen={message.seen} />}</span>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {showReplies && (
        <ul className="max-h-48 shrink-0 overflow-y-auto border-t border-[#E7E4DC] bg-[#ffffff]">
          {QUICK_REPLIES.map((reply) => (
            <li key={reply}>
              <button type="button" onClick={() => { setMessageText(reply); setShowReplies(false); }} className="flex w-full items-center gap-3 border-b border-[#F0EEE9] px-4 py-3 text-left text-sm text-[#292524] active:bg-[#F5F4F0]">
                <Zap className="h-4 w-4 shrink-0 text-[#15803D]" />{reply}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={onSend} className="flex shrink-0 items-center gap-2 bg-[#F1EEE6] px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1">
        <div className="flex min-w-0 flex-1 items-center rounded-full bg-[#ffffff] pl-1 pr-3 shadow-sm">
          <button type="button" onClick={() => setShowReplies((open) => !open)} aria-expanded={showReplies} aria-label="Quick replies" className={`${ICON_BUTTON} ${showReplies ? 'text-[#15803D]' : 'text-[#78716C]'}`}><Zap className="h-5 w-5" /></button>
          <input value={messageText} onChange={(event) => setMessageText(event.target.value)} aria-label="Message" placeholder="Message" enterKeyHint="send" className="h-12 min-w-0 flex-1 !border-0 !bg-transparent text-base text-[#1C1917] !shadow-none !outline-none placeholder:text-[#A8A29E]" />
        </div>
        <button type="submit" disabled={sending || !messageText.trim()} aria-label="Send" className={`grid h-12 w-12 !min-h-12 shrink-0 place-items-center rounded-full shadow-sm disabled:opacity-45 ${BRAND}`}><SendHorizontal className="h-5 w-5" /></button>
      </form>
    </>
  );
}

/** Lane Chat on phones and tablets: a full-screen messenger, one screen at a time. */
export default function LaneChatMobile({
  businessName, tab, setTab, threads, unreadCount, filter, setFilter, search, setSearch,
  activeThread, onOpenThread, onCloseThread, messageText, setMessageText, onSend, sending,
  onNewChat, onExit, statusPanel, category, chatCount, statusCount, onEditProfile,
}) {
  const title = tab === 'STATUS' ? 'Status' : tab === 'PROFILE' ? 'Profile' : 'Lane Chat';
  return (
    <div className="fixed inset-0 z-50 flex h-[100dvh] flex-col bg-[#ffffff]">
      {tab === 'CHAT' && activeThread ? (
        <Conversation thread={activeThread} messageText={messageText} setMessageText={setMessageText} onSend={onSend} sending={sending} onBack={onCloseThread} />
      ) : (
        <>
          <header className={`shrink-0 ${BRAND}`}>
            <div className="flex items-center gap-1 px-1 py-2">
              <button type="button" onClick={tab === 'PROFILE' ? () => setTab('CHAT') : onExit} aria-label={tab === 'PROFILE' ? 'Back to chats' : 'Leave Lane Chat'} className={ICON_BUTTON}><ArrowLeft className="h-6 w-6" /></button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xl font-bold leading-tight tracking-tight">{title}</p>
                <p className="truncate text-xs opacity-70">{businessName}</p>
              </div>
              {tab !== 'PROFILE' && <button type="button" onClick={() => setTab('PROFILE')} aria-label="Business profile" className={ICON_BUTTON}><UserRound className="h-6 w-6" /></button>}
            </div>
            {tab === 'CHAT' && (
              <div className="px-3 pb-3">
                <label className="flex h-11 items-center gap-2.5 rounded-full bg-white/15 px-4">
                  <Search className="h-4 w-4 shrink-0 opacity-80" />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search chats" placeholder="Search name or message" className="min-w-0 flex-1 !border-0 !bg-transparent text-base !text-inherit !shadow-none !outline-none placeholder:text-white/65" />
                  {search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search" className="grid h-7 w-7 !min-h-7 place-items-center"><X className="h-4 w-4" /></button>}
                </label>
              </div>
            )}
          </header>

          {tab === 'CHAT' ? (
            <div className="relative flex min-h-0 flex-1 flex-col">
              <div className="flex shrink-0 gap-2 px-4 py-2.5">
                {[['ALL', 'All'], ['UNREAD', 'Unread']].map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`h-8 !min-h-8 rounded-full px-4 text-[13px] font-semibold ${filter === key ? 'bg-[#D7F2E0] text-[#14532D]' : 'bg-[#F1EFE9] text-[#57534E]'}`}>
                    {label}{key === 'UNREAD' && unreadCount > 0 ? ` ${unreadCount}` : ''}
                  </button>
                ))}
              </div>
              {threads.length ? (
                <ul className="min-h-0 flex-1 overflow-y-auto pb-24">
                  {threads.map((thread) => <ThreadRow key={thread.id} thread={thread} onOpen={() => onOpenThread(thread.id)} />)}
                </ul>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 px-10 text-center">
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-[#D7F2E0] text-[#14532D]"><MessageCircle className="h-7 w-7" /></span>
                  <p className="text-base font-semibold text-[#1C1917]">{search ? 'No chats match' : filter === 'UNREAD' ? 'You are all caught up' : 'No chats yet'}</p>
                  <p className="text-sm text-[#6B665F]">{search ? 'Try another name or word.' : filter === 'UNREAD' ? 'New messages will appear here.' : 'Start one with the button below.'}</p>
                </div>
              )}
              <button type="button" onClick={onNewChat} aria-label="New chat" className={`absolute bottom-4 right-4 grid h-14 w-14 !min-h-14 place-items-center rounded-2xl shadow-[0_8px_20px_rgba(0,0,0,0.25)] ${BRAND}`}><MessageSquarePlus className="h-6 w-6" /></button>
            </div>
          ) : (
            <div className={`min-h-0 flex-1 overflow-y-auto bg-[#F6F5F1] ${tab === 'STATUS' ? 'p-3' : ''}`}>
              {tab === 'STATUS' ? statusPanel : (
                <>
                  <div className="flex flex-col items-center gap-2 bg-[#ffffff] px-4 py-6 text-center">
                    <Avatar name={businessName} size="h-24 w-24 text-3xl" />
                    <p className="text-xl font-bold text-[#1C1917]">{businessName}</p>
                    <p className="text-sm capitalize text-[#6B665F]">{String(category || '').toLowerCase()} on Lane Chat</p>
                  </div>
                  <ul className="mt-2 divide-y divide-[#EDEBE5] bg-[#ffffff]">
                    {[[MessageCircle, 'Chats', chatCount, () => setTab('CHAT')], [CircleDashed, 'Live status updates', statusCount, () => setTab('STATUS')], [Store, 'Edit business profile', null, onEditProfile]].map(([Icon, label, value, open]) => (
                      <li key={label}>
                        <button type="button" onClick={open} className="flex w-full items-center gap-4 px-4 py-4 text-left active:bg-[#F5F4F0]">
                          <Icon className="h-5 w-5 shrink-0 text-[#57534E]" />
                          <span className="flex-1 text-[15px] font-medium text-[#1C1917]">{label}</span>
                          {value !== null && <span className="text-sm tabular-nums text-[#6B665F]">{value}</span>}
                          <ChevronRight className="h-4 w-4 shrink-0 text-[#A8A29E]" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}

          <nav aria-label="Lane Chat sections" className="grid shrink-0 grid-cols-2 border-t border-[#EDEBE5] bg-[#ffffff] pb-[env(safe-area-inset-bottom)]">
            {[['CHAT', 'Chats', MessageCircle, unreadCount], ['STATUS', 'Status', CircleDashed, 0]].map(([key, label, Icon, count]) => {
              const active = tab === key;
              return (
                <button key={key} type="button" aria-current={active ? 'page' : undefined} onClick={() => setTab(key)} className="flex flex-col items-center gap-1 py-2">
                  <span className={`relative grid h-8 w-16 place-items-center rounded-full ${active ? 'bg-[#D7F2E0] text-[#14532D]' : 'text-[#57534E]'}`}>
                    <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
                    {count > 0 && <span className="absolute -top-1 right-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#15803D] px-1 text-[10px] font-bold text-[#ffffff]">{count}</span>}
                  </span>
                  <span className={`text-xs ${active ? 'font-bold text-[#1C1917]' : 'font-medium text-[#57534E]'}`}>{label}</span>
                </button>
              );
            })}
          </nav>
        </>
      )}
    </div>
  );
}
