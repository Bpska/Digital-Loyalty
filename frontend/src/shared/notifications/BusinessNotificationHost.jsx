import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellRing, CalendarCheck, Coffee, Hotel, Scissors, Volume2, X } from 'lucide-react';
import { useBusinessNotificationStore } from './businessNotificationStore';
import { createNotificationSound } from './notificationSound';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import './businessNotifications.css';

export const notificationIcon = kind => kind === 'HOTEL' ? Hotel : kind === 'SALON' ? Scissors : Coffee;
export const notificationTime = value => new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function PersistentAlert({ item }) {
  const navigate = useNavigate();
  const { panelRef, close } = useRightSlideExit(() => useBusinessNotificationStore.getState().dismiss(item.id));
  const Icon = notificationIcon(item.kind);
  return <article ref={panelRef} className="business-live-alert" data-notification-id={item.id} aria-label={item.title}>
    <div className="business-live-alert-icon"><Icon size={20} /></div>
    <div className="business-live-alert-content"><span className="business-live-alert-label"><BellRing size={11} />{item.link === '/pos/tables' ? 'Bill request' : item.link?.startsWith('/inventory') || item.link?.startsWith('/cafe/stock') ? 'Menu and stock' : 'New from the app'}</span><h3>{item.title}</h3><p>{item.message}</p><div className="business-live-alert-actions"><button type="button" onClick={() => { void useBusinessNotificationStore.getState().dismiss(item.id); navigate(item.link); }}><CalendarCheck size={13} />{item.kind !== 'CAFE' ? 'View booking' : item.link === '/pos/tables' ? 'Open billing' : item.link?.includes('orders') ? 'View order' : 'View'}</button><time dateTime={item.createdAt}>{notificationTime(item.createdAt)}</time></div></div>
    <button type="button" className="business-live-alert-close" aria-label={`Dismiss ${item.title}`} onClick={close}><X size={16} /></button>
  </article>;
}

export default function BusinessNotificationHost({ scope, panelOpen }) {
  const activeScope = useBusinessNotificationStore(state => state.scope);
  const items = useBusinessNotificationStore(state => state.items);
  const unreadCount = useBusinessNotificationStore(state => state.unreadCount);
  const error = useBusinessNotificationStore(state => state.error);
  const sound = useRef(null);
  const [soundBlocked, setSoundBlocked] = useState(false);
  useEffect(() => {
    const store = useBusinessNotificationStore.getState(); store.reset(scope);
    useMockSessionStore.getState().setBadge('unreadNotifications', 0);
    if (!scope) return;
    sound.current = createNotificationSound(scope, setSoundBlocked);
    const unlock = () => sound.current?.unlock();
    document.addEventListener('pointerdown', unlock, { capture: true }); document.addEventListener('keydown', unlock, { capture: true });
    let stopped = false; let timer; let request; let sequence = 0;
    const poll = async () => {
      const current = ++sequence; request?.abort(); request = new AbortController();
      await useBusinessNotificationStore.getState().refresh(scope, request.signal);
      if (!stopped && current === sequence) timer = setTimeout(poll, document.visibilityState === 'visible' ? 2000 : 15000);
    };
    const resume = () => { if (document.visibilityState === 'visible') { clearTimeout(timer); void poll(); } };
    void poll(); document.addEventListener('visibilitychange', resume);
    return () => { stopped = true; clearTimeout(timer); request?.abort(); document.removeEventListener('visibilitychange', resume); document.removeEventListener('pointerdown', unlock, true); document.removeEventListener('keydown', unlock, true); sound.current?.destroy(); sound.current = null; useBusinessNotificationStore.getState().reset(null); useMockSessionStore.getState().setBadge('unreadNotifications', 0); };
  }, [scope]);
  useEffect(() => { if (scope) useMockSessionStore.getState().setBadge('unreadNotifications', unreadCount); }, [scope, unreadCount]);
  useEffect(() => { if (scope && panelOpen) void useBusinessNotificationStore.getState().markRead(); }, [scope, panelOpen, items]);
  useEffect(() => { if (scope) sound.current?.notify(items.filter(item => !item.dismissed).map(item => item.id)); }, [scope, items]);
  if (!scope) return null;
  const allAlerts = activeScope === scope ? items.filter(item => !item.dismissed) : [];
  const alerts = allAlerts.slice(0, 3);
  return <div className="business-live-alert-stack" role="region" aria-label="New app bookings and orders" aria-live="polite" aria-relevant="additions">
    {soundBlocked && alerts.length > 0 && <button className="business-alert-enable-sound" type="button" onClick={() => sound.current?.unlock()}><Volume2 size={14} />Enable notification sound</button>}
    {error && alerts.length > 0 && <p className="business-notification-sync-error">{error}</p>}
    {alerts.map(item => <PersistentAlert item={item} key={item.id} />)}
  </div>;
}
