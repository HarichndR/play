'use client';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Circle, CheckCircle2, Inbox } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

function formatTimeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function NotificationsContent() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications?limit=50');
      setNotifications(data.notifications || []);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) fetchNotifications();
  }, [user, fetchNotifications]);

  if (!user) {
    return (
      <div className="empty-state" style={{ paddingTop: '120px' }}>
        <div className="empty-state-icon">🔔</div>
        <h3 className="font-display text-2xl">Sign In Required</h3>
        <p className="text-on-surface-variant">Please sign in to view your activity and match alerts.</p>
        <Link href="/auth/login" className="btn btn-primary mt-6">Sign In Now</Link>
      </div>
    );
  }

  const markRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch {
      toast.error('Failed to mark as read');
    }
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark all as read');
    }
  };

  const getNotificationLink = (n: any) => {
    if (n.data?.eventId) return `/events/${n.data.eventId}`;
    if (n.data?.bookingId) return '/bookings';
    if (n.data?.inviteCode) return `/join/${n.data.inviteCode}`;
    return null;
  };

  return (
    <div className="container" style={{ paddingTop: '100px', paddingBottom: '120px', maxWidth: '800px' }}>
      <header className="mb-12 flex justify-between items-end">
        <div>
          <h1 className="font-display text-6xl font-black tracking-tighter flex items-center gap-4">
            <Bell className="text-primary" size={48} strokeWidth={2.5} />
            Alert <span className="text-gradient">Feed</span>
          </h1>
          <p className="text-on-surface-variant text-xl mt-2 font-medium">
            Stay updated with your match schedules and community activity
          </p>
        </div>
        {notifications.some((n) => !n.isRead) && (
          <button
            className="btn btn-ghost font-black text-xs uppercase tracking-widest text-primary"
            onClick={markAllRead}
          >
            Mark all read
          </button>
        )}
      </header>

      {loading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: '100px', borderRadius: 'var(--radius-lg)' }} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {notifications.length > 0 ? (
            <AnimatePresence mode="popLayout">
              {notifications.map((n, i) => {
                const link = getNotificationLink(n);
                const content = (
                  <motion.div
                    key={n._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="card relative flex items-start gap-6 p-8 transition-colors hover:bg-surface-lowest"
                    onClick={() => !n.isRead && markRead(n._id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className={`mt-1 ${n.isRead ? 'text-on-surface-variant' : 'text-primary'}`}>
                      {n.isRead ? (
                        <CheckCircle2 size={24} strokeWidth={1.5} />
                      ) : (
                        <Circle size={24} fill="currentColor" className="animate-pulse" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-1">
                        <h3 className={`text-xl font-black ${n.isRead ? 'text-on-surface' : 'text-primary'}`}>
                          {n.title}
                        </h3>
                        <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                          {formatTimeAgo(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-on-surface-variant text-lg font-medium leading-relaxed">{n.message}</p>
                    </div>
                  </motion.div>
                );

                return link ? (
                  <Link key={n._id} href={link} style={{ textDecoration: 'none', color: 'inherit' }}>
                    {content}
                  </Link>
                ) : (
                  <div key={n._id}>{content}</div>
                );
              })}
            </AnimatePresence>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-32">
              <div className="w-24 h-24 bg-surface-low rounded-full flex items-center justify-center mb-8 mx-auto">
                <Inbox size={48} className="text-on-surface-variant opacity-20" />
              </div>
              <h3 className="text-3xl font-black mb-2">No new alerts</h3>
              <p className="text-on-surface-variant text-lg">
                We&apos;ll notify you when something important happens.
              </p>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <div className="page-layout">
      <NotificationsContent />
    </div>
  );
}
