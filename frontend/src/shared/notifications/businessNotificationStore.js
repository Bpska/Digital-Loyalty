import { create } from 'zustand';
import { apiClient } from '@/shared/api/client';

const unwrap = response => response?.success === true ? response.data : response;
export const notificationOwnerKey = (user, category) => {
  const kind = String(category || user?.businessCategory || user?.business?.category || '').toUpperCase();
  const businessId = user?.businessId || user?.business?.id || user?.memberships?.[0]?.businessId;
  // A staff login is alerted only if it takes table payments, and then only about bill requests.
  const cashier = Boolean(user?.staffPanel?.allowedItems?.some(id => ['billing-tables', 'billing-bill'].includes(id)));
  const allowed = user?.staffPanel ? cashier : !user?.membershipRole || ['OWNER', 'ADMIN', 'MANAGER'].includes(user.membershipRole);
  if (!user?.id || !businessId || !allowed || !/HOTEL|LODGE|CAFE|COFFEE|BAKERY|RESTAURANT|SALON/.test(kind)) return null;
  return `${businessId}:${user.id}`;
};

export const useBusinessNotificationStore = create((set, get) => ({
  scope: null, items: [], unreadCount: 0, loaded: false, error: '', reading: [], dismissing: [], revision: 0,
  reset: scope => set({ scope, items: [], unreadCount: 0, loaded: false, error: '', reading: [], dismissing: [], revision: 0 }),
  ingest: (scope, data) => {
    if (scope !== get().scope || !Array.isArray(data?.notifications)) return;
    const { reading, dismissing } = get();
    const items = data.notifications.map(item => ({ ...item, unread: item.unread && !reading.includes(item.id), dismissed: item.dismissed || dismissing.includes(item.id) }));
    set({ items, unreadCount: Math.max(0, Number(data.unreadCount || 0) - data.notifications.filter(item => item.unread && reading.includes(item.id)).length), loaded: true, error: '' });
  },
  refresh: async (scope, signal) => {
    const revision = get().revision;
    try {
      const data = unwrap(await apiClient.get('/business/notifications', { signal }));
      if (!signal?.aborted && get().revision === revision) get().ingest(scope, data);
    } catch (err) { if (!signal?.aborted && get().scope === scope) set({ error: 'Notifications could not sync. Reconnecting…' }); }
  },
  markRead: async () => {
    const { scope, items, reading, unreadCount } = get();
    const ids = items.filter(item => item.unread && !reading.includes(item.id)).map(item => item.id);
    if (!ids.length || !scope) return;
    set(state => ({ revision: state.revision + 1, reading: [...reading, ...ids], items: items.map(item => ids.includes(item.id) ? { ...item, unread: false } : item), unreadCount: Math.max(0, unreadCount - ids.length) }));
    try { for (let start = 0; start < ids.length; start += 200) await apiClient.post('/business/notifications/read', { ids: ids.slice(start, start + 200) }); }
    catch { if (get().scope === scope) set({ error: 'Could not save read status. We will retry.' }); }
    finally {
      if (get().scope === scope) { set(state => ({ revision: state.revision + 1, reading: state.reading.filter(id => !ids.includes(id)) })); }
    }
  },
  dismiss: async id => {
    const { scope } = get();
    if (!scope) return;
    set(state => ({ revision: state.revision + 1, dismissing: [...state.dismissing, id], items: state.items.map(item => item.id === id ? { ...item, dismissed: true } : item) }));
    try { await apiClient.post(`/business/notifications/${id}/dismiss`); }
    catch { if (get().scope === scope) set(state => ({ error: 'Could not save dismissal. Please try again.', items: state.items.map(item => item.id === id ? { ...item, dismissed: false } : item) })); }
    finally { if (get().scope === scope) set(state => ({ revision: state.revision + 1, dismissing: state.dismissing.filter(value => value !== id) })); }
  },
}));
