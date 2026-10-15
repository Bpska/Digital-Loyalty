import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Loader2
} from 'lucide-react';

const FALLBACK_NOTIFICATIONS = [
  {
    id: 'notif_1',
    category: 'orders',
    title: 'New Dine-In Order #K-208',
    message: 'Table T-4 added 3 items: Paneer Tikka (x1), Butter Naan (x2), Masala Chai (x2). Sent to KDS.',
    time: '2m ago',
    unread: true,
    link: '/restaurant/live-orders',
    type: 'teal'
  },
  {
    id: 'notif_2',
    category: 'alerts',
    title: 'Low Stock Reorder Alert',
    message: 'Paracetamol 500mg (Batch EXP-2026) reached reorder threshold (14 strips remaining).',
    time: '12m ago',
    unread: true,
    link: '/inventory/expiry',
    type: 'amber'
  },
  {
    id: 'notif_3',
    category: 'hotel',
    title: 'Hotel Check-out Due',
    message: 'Room 302 (Ramesh Kothari) check-out scheduled for 11:00 AM. Unsettled folio ₹4,250.',
    time: '24m ago',
    unread: true,
    link: '/hotel/front-desk/today',
    type: 'blue'
  },
  {
    id: 'notif_4',
    category: 'loyalty',
    title: 'Loyalty Reward Redeemed',
    message: 'Rahul Patnaik redeemed "Free Cappuccino" voucher at Counter 1 (OTP verified).',
    time: '1h ago',
    unread: false,
    link: '/loyalty/rewards',
    type: 'purple'
  },
  {
    id: 'notif_5',
    category: 'alerts',
    title: 'Thermal Printer Offline',
    message: 'Receipt Printer "Kitchen 80mm KOT" disconnected from IP 192.168.1.104.',
    time: '2h ago',
    unread: false,
    link: '/settings/printers',
    type: 'red'
  }
];

export default function NotificationsPanel({ isOpen, onClose }) {
  const [notifications, setNotifications] = useState(FALLBACK_NOTIFICATIONS);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Load from MSW endpoint when opened
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const fetchNotifs = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/v1/notifications');
        if (res.ok && isMounted) {
          const data = await res.json();
          if (data.notifications) {
            setNotifications(data.notifications);
          }
        }
      } catch (e) {
        // Fallback kept
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchNotifs();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const filtered = notifications.filter((n) => {
    if (activeTab === 'all') return true;
    return n.category === activeTab;
  });

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleMarkAllRead = async () => {
    try {
      await fetch('/api/v1/notifications/read-all', { method: 'POST' });
    } catch (e) {}
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleClearAll = async () => {
    try {
      await fetch('/api/v1/notifications', { method: 'DELETE' });
    } catch (e) {}
    setNotifications([]);
  };

  const handleNotificationClick = async (n) => {
    try {
      await fetch(`/api/v1/notifications/${n.id}/read`, { method: 'PATCH' });
    } catch (e) {}

    setNotifications((prev) =>
      prev.map((item) => (item.id === n.id ? { ...item, unread: false } : item))
    );
    onClose();
    if (n.link) {
      navigate(n.link);
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'orders':
        return UtensilsCrossed;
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
      className="fixed inset-0 z-50 flex items-start justify-end p-2 sm:p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150 font-sans"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-[90vh] max-h-[640px] rounded-3xl bg-white shadow-2xl border border-slate-200 flex flex-col overflow-hidden text-slate-800 animate-in slide-in-from-right-4 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center font-bold">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-slate-900">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-600 text-white shadow-xs">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">Live feed from MSW broker</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={handleMarkAllRead}
              className="p-1.5 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-slate-100 transition-colors"
              title="Mark all as read"
            >
              <CheckCheck className="w-4 h-4" />
            </button>
            <button
              onClick={handleClearAll}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition-colors"
              title="Clear all"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="px-4 py-2 border-b border-slate-100 flex gap-1.5 overflow-x-auto text-xs bg-white shrink-0 scrollbar-none">
          {[
            { id: 'all', label: 'All' },
            { id: 'orders', label: 'Orders & KDS' },
            { id: 'alerts', label: 'Alerts' },
            { id: 'hotel', label: 'Hotel PMS' },
            { id: 'loyalty', label: 'Loyalty' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Notifications list */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
              <span className="text-xs">Fetching notifications...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 text-slate-300 mx-auto flex items-center justify-center mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700">All caught up!</p>
              <p className="text-xs text-slate-400 mt-0.5">
                No active notifications in this category.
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
                    item.unread
                      ? 'bg-teal-50/30 hover:bg-teal-50/60'
                      : 'hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <div
                    className={`h-9 w-9 rounded-2xl shrink-0 flex items-center justify-center ${
                      item.unread
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        className={`text-xs truncate ${
                          item.unread
                            ? 'font-bold text-slate-900'
                            : 'font-semibold text-slate-700'
                        }`}
                      >
                        {item.title}
                      </h4>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-300" />
                        {item.time}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                      {item.message}
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-teal-700 font-semibold hover:underline">
                        View Details →
                      </span>
                      {item.unread && (
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-[11px] text-slate-400 shrink-0">
          <span>Synced with Mock Service Worker</span>
          <button
            onClick={() => {
              onClose();
              navigate('/account/notifications');
            }}
            className="text-slate-600 font-medium hover:text-slate-900"
          >
            Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
