import { useState, useEffect, useRef, useCallback } from 'react';
import { getNotifications, markRead, markAllRead } from '../api/notifications';
import {
  Bell, Check, CheckCheck, UserCheck, UserX, ArrowUpDown,
  CalendarCheck, CalendarX, PackagePlus, X,
} from 'lucide-react';

const ICON_MAP = {
  agent_approved: { icon: UserCheck, color: '#3a8563', bg: '#edf7f2' },
  agent_rejected: { icon: UserX, color: '#c93a4e', bg: '#fdf2f3' },
  agent_tier_changed: { icon: ArrowUpDown, color: '#466897', bg: '#e2eaf4' },
  booking_confirmed: { icon: CalendarCheck, color: '#3a8563', bg: '#edf7f2' },
  booking_cancelled: { icon: CalendarX, color: '#c93a4e', bg: '#fdf2f3' },
  new_booking: { icon: PackagePlus, color: '#466897', bg: '#e2eaf4' },
};

function timeAgo(dateStr) {
  const now = new Date();
  const date = new Date(dateStr);
  const seconds = Math.floor((now - date) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await getNotifications(15);
      setNotifications(data.notifications);
      setUnreadCount(data.unread_count);
    } catch {
      // Notifications are non-critical and retried on the next poll.
    }
  }, []);

  // Close on click outside
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Poll for unread count every 30 seconds
  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  const handleOpen = () => {
    setOpen(!open);
    if (!open) loadNotifications();
  };

  const handleMarkRead = async (id) => {
    try {
      await markRead(id);
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, isRead: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {
      // The next poll reconciles state if the request fails.
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // The next poll reconciles state if the request fails.
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell button */}
      <button
        onClick={handleOpen}
        className="relative p-2 rounded-lg hover:bg-[var(--surface-alt)] transition-colors"
        aria-label="Notifications"
      >
        <Bell size={20} className="text-[var(--text-secondary)]" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px]">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex items-center justify-center min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full px-1">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-[360px] max-w-[calc(100vw-32px)] bg-white/95 backdrop-blur-md rounded-xl border border-[var(--border)] shadow-2xl shadow-black/15 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--surface)]/50">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text)]">Notifications</h3>
              {unreadCount > 0 && (
                <p className="text-[11px] text-[var(--text-secondary)]">{unreadCount} unread</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[11px] font-medium text-[var(--primary)] hover:underline flex items-center gap-1"
                >
                  <CheckCheck size={12} /> Mark all read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)]"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Notification list */}
          <div className="max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-12 text-center">
                <Bell size={28} className="mx-auto text-gray-200 mb-2" />
                <p className="text-sm text-[var(--text-secondary)]">No notifications yet</p>
              </div>
            ) : (
              notifications.map((notif) => {
                const config = ICON_MAP[notif.type] || ICON_MAP.new_booking;
                const Icon = config.icon;
                return (
                  <div
                    key={notif.id}
                    onClick={() => !notif.isRead && handleMarkRead(notif.id)}
                    className={`flex gap-3 px-4 py-3 border-b border-[var(--border)] last:border-0 cursor-pointer transition-colors ${
                      notif.isRead
                        ? 'bg-white hover:bg-gray-50'
                        : 'bg-blue-50/40 hover:bg-blue-50/70'
                    }`}
                  >
                    {/* Icon */}
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ background: config.bg }}
                    >
                      <Icon size={16} style={{ color: config.color }} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-[13px] leading-tight ${notif.isRead ? 'text-[var(--text-secondary)]' : 'text-[var(--text)] font-medium'}`}>
                          {notif.title}
                        </p>
                        {!notif.isRead && (
                          <div className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 line-clamp-2 leading-relaxed">
                        {notif.message}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-1">
                        {timeAgo(notif.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
