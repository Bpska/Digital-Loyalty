import CountBadge from '@/shared/components/ui/CountBadge';
import BusinessNotificationsPanel from '@/shared/notifications/BusinessNotificationsPanel';
import { notificationOwnerKey } from '@/shared/notifications/businessNotificationStore';
import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  X,
  Bell,
  UtensilsCrossed,
  AlertTriangle,
  Hotel,
  Award,
  CheckCircle2,
  Clock,
  Trash2,
  CheckCheck,
  Loader2,
  Coffee,
} from 'lucide-react';
import { httpClient } from '@/core/api/httpClient';
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore } from '@/store/mockSessionStore';
import { brandFoodPanelText, isFoodDiningCategory } from '@/shared/utils/businessPanel';

export default function NotificationsPanel(props) {
  const user = useAuthStore(state => state.user);
  const category = useMockSessionStore(state => state.businessCategory);
  return notificationOwnerKey(user, category) ? <BusinessNotificationsPanel {...props} /> : <LegacyNotificationsPanel {...props} />;
}

function LegacyNotificationsPanel({ isOpen, onClose }) {
  const { panelRef, close: closePanel } = useRightSlideExit(onClose);
  const [notifications, setNotifications] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuthStore();
  const { businessCategory } = useMockSessionStore();

  const rawCategory = useMemo(
    () =>
      String(
        user?.businessCategory ||
          user?.business?.category ||
          user?.memberships?.[0]?.business?.category ||
          businessCategory ||
          (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : '') ||
          'CAFE',
      )
        .trim()
        .toUpperCase(),
    [user, businessCategory],
  );

  const isCafeMode = useMemo(() => {
    if (pathname.startsWith('/hotel')) return false;
    return isFoodDiningCategory(rawCategory);
  }, [pathname, rawCategory]);

  // Load live café operational alerts from PostgreSQL dashboard endpoint
  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('all');

    let isMounted = true;
    const fetchNotifs = async () => {
      try {
        setLoading(true);
        const built = [];
        if (isCafeMode) {
          const dashRes = await httpClient.get('/business/restaurant/dashboard').catch(() => null);
          const dash = dashRes?.data ?? dashRes;
          if (dash) {
            (dash.recentOrders || []).slice(0, 6).forEach((ord) => {
              built.push({
                id: `ord-${ord.id}`,
                category: 'orders',
                title: `${ord.orderNo} · ${ord.type}`,
                message: `${ord.itemSummary || 'Café order'} — ₹${Number(ord.amount || 0).toLocaleString('en-IN')} (${ord.status})`,
                time: ord.status,
                unread: ord.status !== 'Completed',
                link: ord.status === 'Completed' ? '/pos/history' : '/restaurant/live-orders',
              });
            });

            (dash.inventoryAlerts || []).forEach((al) => {
              if (al.severity === 'Healthy') return;
              built.push({
                id: `inv-${al.id}`,
                category: 'alerts',
                title: `${al.severity}: ${al.name}`,
                message: `Remaining café stock: ${al.remainingLabel}. Restock recommended.`,
                time: 'Inventory',
                unread: true,
                link: '/inventory/items',
              });
            });
          }
        }

        const res = await httpClient.get('/customer/notifications').catch(() => null);
        const data = res?.data ?? res;
        const serverItems = Array.isArray(data?.items) ? data.items : Array.isArray(data?.notifications) ? data.notifications : [];
        serverItems.forEach((n, idx) => {
          const t = String(n.type || 'system').toLowerCase();
          built.push({
            id: n.id || `srv-${idx}`,
            category: t === 'reward' || t === 'offer' ? 'loyalty' : t === 'hotel' ? 'hotel' : 'alerts',
            title: n.title || 'Notification',
            message: n.body || n.message || '',
            time: n.createdAt ? new Date(n.createdAt).toLocaleString() : 'Recent',
            unread: !n.isRead,
            link: n.deepLink || '/account/notifications',
            isServer: true,
          });
        });

        if (isMounted) {
          setNotifications(built);
        }
      } catch {
        if (isMounted) setNotifications([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchNotifs();
    return () => {
      isMounted = false;
    };
  }, [isOpen, isCafeMode]);

  if (!isOpen) return null;

  const tabs = isCafeMode
    ? [
        { id: 'all', label: brandFoodPanelText('All Café', rawCategory) },
        { id: 'orders', label: 'Orders & KDS' },
        { id: 'alerts', label: 'Stock Alerts' },
        { id: 'loyalty', label: 'Loyalty' },
      ]
    : [
        { id: 'all', label: 'All' },
        { id: 'orders', label: 'Orders' },
        { id: 'alerts', label: 'Alerts' },
        { id: 'hotel', label: 'Hotel PMS' },
        { id: 'loyalty', label: 'Loyalty' },
      ];

  const filtered = notifications.filter((n) => {
    if (activeTab === 'all') return true;
    return n.category === activeTab;
  });

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    void httpClient.post('/customer/notifications/read-all').catch(() => {});
  };

  const handleClearAll = () => {
    setNotifications([]);
    void httpClient.delete('/customer/notifications').catch(() => {});
  };

  const handleNotificationClick = (n) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === n.id ? { ...item, unread: false } : item)),
    );
    if (n.isServer && n.id) {
      void httpClient.post(`/customer/notifications/${encodeURIComponent(n.id)}/read`).catch(() => {});
    }
    closePanel(() => {
      if (n.link) {
        navigate(n.link);
      }
    });
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'orders':
        return isCafeMode ? Coffee : UtensilsCrossed;
      case 'alerts':
        return AlertTriangle;
      case 'hotel':
        return Hotel;
      case 'loyalty':
        return Award;
      default:
        return Bell;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end p-2 sm:p-4 bg-[#1E0C04]/45 backdrop-blur-xs animate-in fade-in duration-150 font-sans"
      onClick={closePanel}
    >
      <div
        ref={panelRef}
        role="dialog" aria-modal="true" aria-label="Notifications panel"
        className={`w-full max-w-md h-[90vh] max-h-[640px] rounded-3xl shadow-2xl border flex flex-col overflow-hidden animate-in slide-in-from-right-4 duration-200 ${
          isCafeMode
            ? 'bg-[#FFFDFB] border-[#E8D5C3] text-[#2B1409]'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`p-4 border-b flex items-center justify-between shrink-0 ${
            isCafeMode ? 'border-[#EFE1D3] bg-[#FFF8F1]' : 'border-slate-100 bg-slate-50/50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`h-8 w-8 rounded-xl border flex items-center justify-center font-bold ${
                isCafeMode
                  ? 'bg-[#FBE8D4] border-[#EBC5A0] text-[#B84A14]'
                  : 'bg-teal-50 border-teal-200 text-teal-700'
              }`}
            >
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm">
                  {isCafeMode ? brandFoodPanelText('Café Notifications', rawCategory) : 'Notifications'}
                </h3>
                {unreadCount > 0 && (
                  <CountBadge count={unreadCount}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow-xs ${
                      isCafeMode ? 'bg-[#D95D1E]' : 'bg-teal-600'
                    }`}
                  >
                    {unreadCount} active
                  </CountBadge>
                )}
              </div>
              <p className="text-[11px] text-[#8C6D5B]">
                {isCafeMode ? 'Live orders, KDS & stock alerts' : 'Live business activity feed'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={handleMarkAllRead}
              className="p-1.5 rounded-lg text-[#8C6D5B] hover:text-[#2B1409] hover:bg-black/5 transition-colors"
              title="Mark all as read"
            >
              <CheckCheck className="w-4 h-4" />
            </button>
            <button
              onClick={handleClearAll}
              className="p-1.5 rounded-lg text-[#8C6D5B] hover:text-rose-600 hover:bg-black/5 transition-colors"
              title="Clear all"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={closePanel}
              aria-label="Close notifications"
              className="p-1.5 rounded-lg text-[#8C6D5B] hover:text-[#2B1409] hover:bg-black/5 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div
          className={`px-4 py-2 border-b flex gap-1.5 overflow-x-auto text-xs shrink-0 scrollbar-none ${
            isCafeMode ? 'border-[#EFE1D3] bg-[#FFFDFB]' : 'border-slate-100 bg-white'
          }`}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? isCafeMode
                    ? 'bg-[#3B1909] text-white'
                    : 'bg-slate-900 text-white'
                  : isCafeMode
                  ? 'bg-[#F6EAE0] text-[#6F4E37] hover:bg-[#EEDBCE]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Notifications list */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#F2E6DA]">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-[#8C6D5B] gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#D95D1E]" />
              <span className="text-xs">{brandFoodPanelText('Checking live café activity...', rawCategory)}</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FAF2E8] border border-[#E8D5C3] text-[#C29A7C] mx-auto flex items-center justify-center mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold">All caught up!</p>
              <p className="text-xs text-[#8C6D5B] mt-0.5">
                {brandFoodPanelText('No pending café alerts in this section right now.', rawCategory)}
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const Icon = getCategoryIcon(item.category);

              return (
                <div
                  key={item.id}
                  onClick={() => handleNotificationClick(item)}
                  className={`p-4 flex gap-3 cursor-pointer transition-colors ${
                    item.unread ? 'bg-[#FFF6EC] hover:bg-[#FFEFDF]' : 'hover:bg-[#FAF4ED]'
                  }`}
                >
                  <div
                    className={`h-9 w-9 rounded-2xl shrink-0 flex items-center justify-center ${
                      item.unread
                        ? 'bg-[#D95D1E] text-white shadow-xs'
                        : 'bg-[#F3E5D8] text-[#7A543E]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className={`text-xs truncate ${item.unread ? 'font-bold' : 'font-semibold'}`}>
                        {item.title}
                      </h4>
                      <span className="text-[10px] text-[#8C6D5B] whitespace-nowrap shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {item.time}
                      </span>
                    </div>

                    <p className="text-xs text-[#6F5444] line-clamp-2 mt-0.5 leading-relaxed">
                      {item.message}
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-[#C25216] font-bold hover:underline">
                        Open Screen →
                      </span>
                      {item.unread && <span className="h-1.5 w-1.5 rounded-full bg-[#D95D1E]" />}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div
          className={`p-3 border-t flex items-center justify-between text-[11px] shrink-0 ${
            isCafeMode
              ? 'border-[#EFE1D3] bg-[#FAF2E8] text-[#7F5D46]'
              : 'border-slate-100 bg-slate-50/50 text-slate-400'
          }`}
        >
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {brandFoodPanelText('Connected to Live Café Database', rawCategory)}
          </span>
        </div>
      </div>
    </div>
  );
}
