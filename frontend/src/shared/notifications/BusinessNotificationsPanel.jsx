import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Bell, CheckCheck, RefreshCw, X } from 'lucide-react';
import { useBusinessNotificationStore } from './businessNotificationStore';
import { notificationIcon, notificationTime } from './BusinessNotificationHost';
import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import './businessNotifications.css';

export function BusinessNotificationList({ onNavigate }) {
  const items = useBusinessNotificationStore(state => state.items);
  const loaded = useBusinessNotificationStore(state => state.loaded);
  return <div className="business-notification-list">
    {!loaded ? <div className="business-notification-empty"><RefreshCw size={24} className="animate-spin" /><p>Loading notifications…</p></div> : !items.length ? <div className="business-notification-empty"><Bell size={28} /><strong>You're all caught up</strong><p>New app bookings and orders will appear here.</p></div> : items.map(item => {
      const Icon = notificationIcon(item.kind);
      return <button type="button" key={item.id} className="business-notification-item" data-unread={item.unread} onClick={() => onNavigate(item.link)}><span className="business-notification-kind"><Icon size={18} /></span><span className="business-notification-copy"><strong>{item.title}</strong><span>{item.message}</span><time dateTime={item.createdAt}>{notificationTime(item.createdAt)}</time></span><ArrowUpRight size={15} /></button>;
    })}
  </div>;
}

export default function BusinessNotificationsPanel({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { panelRef, close } = useRightSlideExit(onClose);
  const error = useBusinessNotificationStore(state => state.error);
  useEffect(() => {
    if (!isOpen) return;
    const trigger = document.activeElement; const previous = document.body.style.overflow;
    panelRef.current?.showModal(); document.body.style.overflow = 'hidden';
    void useBusinessNotificationStore.getState().markRead();
    return () => { document.body.style.overflow = previous; trigger?.focus?.(); };
  }, [isOpen, panelRef]);
  if (!isOpen) return null;
  return <dialog ref={panelRef} className="business-notification-panel" aria-label="Notifications panel" onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <header><span className="business-notification-heading-icon"><Bell size={20} /></span><div><h2>Notifications</h2><p>App bookings and orders</p></div><button type="button" aria-label="Close notifications" onClick={close}><X size={18} /></button></header>
    {error && <p role="status" className="business-notification-sync-error">{error}</p>}
    <BusinessNotificationList onNavigate={link => close(() => navigate(link))} />
    <footer><CheckCheck size={14} /><span>Opening this panel marks received notifications as read.</span></footer>
  </dialog>;
}
