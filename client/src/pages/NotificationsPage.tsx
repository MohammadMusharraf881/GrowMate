import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { notificationsApi } from '../services/api';
import type { NotificationItem } from '../types';

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationsApi.list(1, 30);
      setItems(res.data.items);
      setUnreadCount(res.data.unreadCount);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMarkRead = async (id: string) => {
    await notificationsApi.markRead(id);
    setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const handleMarkAllRead = async () => {
    await notificationsApi.markAllRead();
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '24px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '4px' }}>Notifications</h1>
          <p style={{ marginBottom: 0 }}>
            {unreadCount > 0 ? `${unreadCount} unread updates` : 'You are all caught up.'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleMarkAllRead}>
            <CheckCheck size={15} />
            Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '240px' }} />
      ) : items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <Bell size={28} style={{ color: 'var(--text-muted-ui)', marginBottom: '12px' }} />
          <h3>No notifications yet</h3>
          <p style={{ marginBottom: 0 }}>
            Updates about circles, activities, project applications, and skill exchanges appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {items.map((n) => (
            <div
              key={n._id}
              className="card-elevated"
              style={{
                padding: '16px 20px',
                borderLeft: n.isRead ? '1px solid var(--border-subtle)' : '4px solid var(--accent-warm)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '16px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: 1, minWidth: '220px' }}>
                <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '4px' }}>
                  <Link to={n.link} onClick={() => !n.isRead && void handleMarkRead(n._id)}>
                    {n.title}
                  </Link>
                </div>
                <p style={{ fontSize: '0.875rem', marginBottom: '4px' }}>{n.message}</p>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Link
                  to={n.link}
                  className="btn btn-secondary btn-sm"
                  onClick={() => !n.isRead && void handleMarkRead(n._id)}
                >
                  Open
                </Link>
                {!n.isRead && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleMarkRead(n._id)}
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
