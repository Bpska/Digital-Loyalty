import CountBadge from '@/shared/components/ui/CountBadge';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { notificationOwnerKey, useBusinessNotificationStore } from '@/shared/notifications/businessNotificationStore';
import { BusinessNotificationList } from '@/shared/notifications/BusinessNotificationsPanel';
import React, { useState, useEffect } from 'react';
import { notificationsApi } from '@/modules/settings/api/settingsApi';

export default function NotificationsPanelPage() {
  const user = useAuthStore(state => state.user);
  const category = useMockSessionStore(state => state.businessCategory);
  return notificationOwnerKey(user, category) ? <OwnerNotificationHistory /> : <LegacyNotificationsPanelPage />;
}
function OwnerNotificationHistory() {
  const navigate = useNavigate();
  const items = useBusinessNotificationStore(state => state.items);
  useEffect(() => { void useBusinessNotificationStore.getState().markRead(); }, [items]);
  return <section className="business-notification-history"><h1 className="text-2xl font-bold mb-2">Notifications</h1><p className="text-sm mb-5">Your app booking and order history.</p><div className="rounded-2xl border overflow-hidden"><BusinessNotificationList onNavigate={navigate} /></div></section>;
}
function LegacyNotificationsPanelPage() {
  const [notifications, setNotifications] = useState([]);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'urgent' | 'warning' | 'info' | 'action'
  const [activeTab, setActiveTab] = useState('center'); // 'center' | 'settings'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadNotifications() {
      setLoading(true);
      try {
        const res = await notificationsApi.getNotifications();
        const list = Array.isArray(res) ? res : (res?.items || res?.data || []);
        if (list) {
          setNotifications(list.map((n, idx) => ({
            id: n.id || `notif-${idx}`,
            title: n.title || 'System Notification',
            desc: n.body || n.message || 'Notification details',
            time: n.createdAt ? n.createdAt.slice(0, 10) : 'Today',
            type: n.level || n.type || 'info',
            unread: !n.isRead,
            actionLabel: n.actionUrl ? 'View' : null
          })));
        }
      } catch (err) {
        console.warn('Notifications load fallback:', err);
      } finally {
        setLoading(false);
      }
    }
    loadNotifications();
  }, []);

  const unreadCount = notifications.filter(n => n.unread).length;

  const markAllRead = async () => {
    try {
      await notificationsApi.markAllAsRead().catch(() => {});
      setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
    } catch (e) {
      setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
    }
  };

  const toggleRead = async (id) => {
    try {
      await notificationsApi.markAsRead(id).catch(() => {});
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, unread: !n.unread } : n));
    } catch (e) {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, unread: !n.unread } : n));
    }
  };

  const dismissNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const filtered = notifications.filter(n => {
    if (filterType === 'all') return true;
    return n.type === filterType;
  });

  return (
    <div className="flex flex-col w-full min-h-screen bg-surface font-body-md text-on-surface antialiased">
      <div className="owner-page-container p-6 lg:p-8 flex flex-col gap-6 max-w-[1500px] mx-auto w-full">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-outline-variant/30">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2.5">
              <h1 className="font-headline-lg text-2xl lg:text-3xl font-bold text-on-surface tracking-tight">
                Operations Notifications &amp; Alerts
              </h1>
              {unreadCount > 0 && (
                <CountBadge count={unreadCount} className="text-xs bg-tertiary-container/20 text-tertiary px-2.5 py-0.5 rounded-full font-bold">
                  {unreadCount} Unread
                </CountBadge>
              )}
            </div>
            <p className="text-body-sm text-on-surface-variant max-w-3xl">
              Real-time operational alerts across kitchen ticket bottlenecks, low inventory thresholds, VIP guest check-ins, and cashier discount overrides.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={markAllRead}
              className="h-9 px-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold border border-outline-variant/20 transition-colors flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">done_all</span>
              <span>Mark All Read</span>
            </button>
            <button
              onClick={() => setActiveTab(activeTab === 'center' ? 'settings' : 'center')}
              className="h-9 px-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold border border-outline-variant/20 transition-colors flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">tune</span>
              <span>{activeTab === 'center' ? 'Preferences' : 'Alert Feed'}</span>
            </button>
          </div>
        </div>

        {activeTab === 'center' ? (
          <>
            {/* Quick Filter Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setFilterType('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
                  filterType === 'all'
                    ? 'bg-primary-container text-on-primary shadow-xs'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <span>All Alerts</span>
                <CountBadge count={notifications.length} className="text-[10px] bg-white/20 px-1.5 py-0.2 rounded-full" />
              </button>
              <button
                onClick={() => setFilterType('urgent')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
                  filterType === 'urgent'
                    ? 'bg-tertiary text-on-tertiary shadow-xs'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
                <span>Critical / Bottlenecks</span>
              </button>
              <button
                onClick={() => setFilterType('warning')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
                  filterType === 'warning'
                    ? 'bg-secondary text-on-secondary shadow-xs'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                <span>Inventory &amp; Stockouts</span>
              </button>
              <button
                onClick={() => setFilterType('info')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
                  filterType === 'info'
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                <span>Hospitality &amp; Guest</span>
              </button>
              <button
                onClick={() => setFilterType('action')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
                  filterType === 'action'
                    ? 'bg-primary-container text-on-primary shadow-xs'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary-container"></span>
                <span>Approvals Required</span>
              </button>
            </div>

            {/* Notification Stream Cards */}
            <div className="flex flex-col gap-3">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl border transition-all duration-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                    item.unread
                      ? 'bg-surface-container-lowest border-primary/30 shadow-sm ring-1 ring-primary/10'
                      : 'bg-surface-container-lowest/60 border-outline-variant/20 opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      item.type === 'urgent'
                        ? 'bg-tertiary-container/20 text-tertiary'
                        : item.type === 'warning'
                        ? 'bg-secondary/20 text-secondary'
                        : item.type === 'info'
                        ? 'bg-primary/20 text-primary'
                        : 'bg-surface-container-high text-on-surface'
                    }`}>
                      <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
                    </div>

                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                          {item.category}
                        </span>
                        <span className="text-outline text-xs">•</span>
                        <span className="text-[11px] text-on-surface-variant">{item.timestamp}</span>
                        {item.unread && (
                          <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-on-surface mt-0.5 leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                        {item.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <button
                      onClick={() => alert(`Triggering: "${item.actionLabel}"`)}
                      className="h-8 px-3 rounded-lg bg-primary-container text-on-primary hover:bg-primary text-xs font-semibold shadow-xs transition-colors"
                    >
                      {item.actionLabel}
                    </button>
                    <button
                      onClick={() => toggleRead(item.id)}
                      title={item.unread ? 'Mark as read' : 'Mark as unread'}
                      className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {item.unread ? 'mark_chat_read' : 'mark_chat_unread'}
                      </span>
                    </button>
                    <button
                      onClick={() => dismissNotification(item.id)}
                      title="Dismiss alert"
                      className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-tertiary transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  </div>
                </div>
              ))}

              {filtered.length === 0 && (
                <div className="p-12 text-center bg-surface-container-lowest rounded-2xl border border-outline-variant/20">
                  <span className="material-symbols-outlined text-4xl text-outline mb-2">notifications_off</span>
                  <h4 className="text-base font-bold text-on-surface">No alerts in this category</h4>
                  <p className="text-xs text-on-surface-variant mt-1">All shift operations are running within threshold parameters.</p>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Notification Preferences View */
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 flex flex-col gap-5 max-w-2xl shadow-sm">
            <div>
              <h3 className="text-base font-bold text-on-surface">Notification Channels &amp; Thresholds</h3>
              <p className="text-xs text-on-surface-variant">Control how and when managerial alerts are dispatched across SMS, email, and sound buzzers.</p>
            </div>

            <div className="divide-y divide-outline-variant/15 text-xs">
              <div className="py-3 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-on-surface block text-sm">Kitchen KOT Delay Audible Buzzer</span>
                  <span className="text-on-surface-variant">Play audio alarm on counter terminal when wait time &gt; 20 mins</span>
                </div>
                <input type="checkbox" defaultChecked className="rounded text-primary w-4 h-4" />
              </div>

              <div className="py-3 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-on-surface block text-sm">Manager PIN Override Push Alerts</span>
                  <span className="text-on-surface-variant">Send instant mobile alert when a bill is voided or discount exceeds 15%</span>
                </div>
                <input type="checkbox" defaultChecked className="rounded text-primary w-4 h-4" />
              </div>

              <div className="py-3 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-on-surface block text-sm">Daily Shift Reconciliation Email</span>
                  <span className="text-on-surface-variant">Send evening summary PDF with gross sales, UPI, cash drawer tally</span>
                </div>
                <input type="checkbox" defaultChecked className="rounded text-primary w-4 h-4" />
              </div>

              <div className="py-3 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-on-surface block text-sm">Drug Batch Expiry Weekly Digest</span>
                  <span className="text-on-surface-variant">Weekly scheduled report for stock expiring in 30 / 60 / 90 days</span>
                </div>
                <input type="checkbox" defaultChecked className="rounded text-primary w-4 h-4" />
              </div>
            </div>

            <div className="pt-3 border-t border-outline-variant/20 flex justify-end">
              <button
                onClick={() => {
                  alert('Notification preferences updated successfully.');
                  setActiveTab('center');
                }}
                className="h-9 px-4 rounded-xl bg-primary-container text-on-primary hover:bg-primary font-semibold text-xs shadow-sm"
              >
                Save Preferences
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
